const slugify = require('slugify');
const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/response');
const { newsSlug } = require('../utils/slug');

async function ensureUniqueSlug(base, excludeNewsId = null) {
  let slug = base || 'haber';
  let suffix = 0;
  while (suffix < 5000) {
    const candidate = suffix === 0 ? slug : `${slug}-${suffix}`;
    const exists = excludeNewsId
      ? await db.get(
          'SELECT id FROM news WHERE slug = ? AND id != ?',
          candidate,
          excludeNewsId
        )
      : await db.get('SELECT id FROM news WHERE slug = ?', candidate);
    if (!exists) return candidate;
    suffix += 1;
  }
  return `${slug}-${Date.now()}`;
}

async function attachTags(rows) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(',');
  const tagRows = ids.length
    ? await db.all(
        `
          SELECT nt.news_id AS news_id, t.id AS id, t.name AS name, t.slug AS slug
          FROM news_tags nt
          INNER JOIN tags t ON t.id = nt.tag_id
          WHERE nt.news_id IN (${placeholders})
        `,
        ...ids
      )
    : [];

  const byNews = {};
  tagRows.forEach((tr) => {
    byNews[tr.news_id] = byNews[tr.news_id] || [];
    byNews[tr.news_id].push({ id: tr.id, name: tr.name, slug: tr.slug });
  });

  return rows.map((row) => ({
    ...row,
    tags: byNews[row.id] || []
  }));
}

function pickSourceFields(body) {
  const b = body || {};
  const sn =
    b.source_name != null && String(b.source_name).trim() !== ''
      ? String(b.source_name).trim()
      : null;
  const ou =
    b.original_url != null && String(b.original_url).trim() !== ''
      ? String(b.original_url).trim()
      : null;
  return { source_name: sn, original_url: ou };
}

function normalizeNewsPayload(body) {
  const {
    title,
    summary,
    content,
    cover_image,
    category_id,
    tag_ids,
    status,
    is_featured
  } = body || {};
  if (!title || !content) {
    throw new AppError(400, 'title ve content zorunludur', 'BAD_REQUEST');
  }

  let st =
    status && ['draft', 'published', 'archived'].includes(status)
      ? status
      : 'draft';

  return {
    title: String(title),
    summary: summary != null ? String(summary) : null,
    content: String(content),
    cover_image:
      cover_image == null || cover_image === '' ? null : String(cover_image),
    category_id: (() => {
      if (
        category_id === undefined ||
        category_id === null ||
        category_id === ''
      ) {
        return null;
      }
      const n = parseInt(category_id, 10);
      return Number.isNaN(n) ? null : n;
    })(),
    tag_ids: Array.isArray(tag_ids)
      ? tag_ids.map((t) => parseInt(t, 10)).filter((n) => !Number.isNaN(n))
      : [],
    status: st,
    is_featured: [true, 1, '1', 'true'].includes(is_featured) ? 1 : 0
  };
}

async function saveNewsTags(tx, newsId, tagIds) {
  await tx.run('DELETE FROM news_tags WHERE news_id = ?', newsId);
  for (const tid of tagIds) {
    try {
      await tx.run(
        'INSERT INTO news_tags (news_id, tag_id) VALUES (?, ?)',
        newsId,
        tid
      );
    } catch (_) {
      /* FK hatası olan etiketler yoksayılır */
    }
  }
}

async function listNews(req, res, next, { adminMode }) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      200,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (!adminMode) {
      conditions.push("n.status = 'published'");
    } else if (req.query.status) {
      conditions.push('n.status = ?');
      params.push(String(req.query.status));
    }

    if (req.query.category) {
      conditions.push('c.slug = ?');
      params.push(String(req.query.category));
    }

    if (req.query.tag) {
      conditions.push(`
        EXISTS (
          SELECT 1 FROM news_tags nt
          INNER JOIN tags t ON t.id = nt.tag_id
          WHERE nt.news_id = n.id AND t.slug = ?
        )
      `.trim());
      params.push(String(req.query.tag));
    }

    if (req.query.search) {
      const needle = String(req.query.search).trim().toLowerCase();
      if (needle.length) {
        conditions.push(`
          (
            INSTR(LOWER(n.title), ?) > 0 OR
            INSTR(LOWER(COALESCE(n.summary, '')), ?) > 0
          )
        `.trim());
        params.push(needle, needle);
      }
    }

    const where =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const totalRow = await db.get(
      `
        SELECT COUNT(*) AS c
        FROM news n
        LEFT JOIN categories c ON c.id = n.category_id
        ${where}
      `,
      ...params
    );
    const total = totalRow.c;

    const rows = await db.all(
      `
        SELECT n.id, n.title, n.slug, n.summary, n.cover_image,
          n.views, n.is_featured, n.status, n.published_at, n.created_at, n.updated_at,
          n.category_id, n.original_url, n.source_name,
          c.name AS category_name, c.slug AS category_slug,
          c.color AS category_color,
          u.username AS author_username
        FROM news n
        LEFT JOIN categories c ON c.id = n.category_id
        LEFT JOIN users u ON u.id = n.author_id
        ${where}
        ORDER BY datetime(COALESCE(n.published_at, n.created_at)) DESC
        LIMIT ? OFFSET ?
      `,
      ...params,
      limit,
      offset
    );

    const enriched = (
      await attachTags(
        rows.map((row) => ({ ...row, is_featured: !!row.is_featured }))
      )
    );

    ok(res, {
      items: enriched,
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit))
    });
  } catch (e) {
    next(e);
  }
}

async function featured(req, res, next) {
  try {
    const rows = await db.all(
      `
        SELECT n.id, n.title, n.slug, n.summary, n.cover_image,
          n.views, n.published_at, n.created_at,
          n.category_id, n.original_url, n.source_name,
          c.name AS category_name, c.slug AS category_slug
        FROM news n
        LEFT JOIN categories c ON c.id = n.category_id
        WHERE n.status = 'published' AND n.is_featured = 1
        ORDER BY datetime(COALESCE(n.published_at, n.created_at)) DESC
      `
    );

    ok(res, await attachTags(rows));
  } catch (e) {
    next(e);
  }
}

function adminAll(req, res, next) {
  return listNews(req, res, next, { adminMode: true });
}

function listPublished(req, res, next) {
  return listNews(req, res, next, { adminMode: false });
}

function legacyOrigins(req) {
  const siteOrigin = (
    process.env.FRONTEND_ORIGIN ||
    process.env.CORS_ORIGIN ||
    'http://localhost:5502'
  )
    .split(',')[0]
    .trim()
    .replace(/\/$/, '');
  const apiOrigin = `${req.protocol}://${req.get('host')}`;
  return { siteOrigin, apiOrigin };
}

function legacyCoverAbsUrl(apiOrigin, coverImage) {
  let gorsel_url = coverImage ? String(coverImage).trim() : '';
  if (
    gorsel_url &&
    !/^https?:\/\//i.test(gorsel_url)
  ) {
    const pathClean = gorsel_url.startsWith('/')
      ? gorsel_url
      : `/${gorsel_url}`;
    gorsel_url = apiOrigin + pathClean;
  }
  return gorsel_url;
}

/**
 * Tekil haber — düz JSON (TR alanları) site içi detay + Kaynağa Git için.
 * GET /api/haberler/:id  (yalnızca sayısal id)
 */
async function detailLegacyById(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ hata: 'Geçersiz haber kimliği' });
    }

    const row = await db.get(
      `
        SELECT n.id, n.title, n.slug, n.summary, n.content, n.cover_image,
          n.published_at, n.created_at, n.original_url, n.source_name,
          c.name AS category_name, c.slug AS category_slug,
          u.username AS author_username
        FROM news n
        LEFT JOIN categories c ON c.id = n.category_id
        LEFT JOIN users u ON u.id = n.author_id
        WHERE n.id = ? AND n.status = 'published'
      `,
      id
    );

    if (!row) {
      return res.status(404).json({ hata: 'Haber bulunamadı' });
    }

    const { apiOrigin } = legacyOrigins(req);
    const gorsel_url = legacyCoverAbsUrl(apiOrigin, row.cover_image);
    const ext = row.original_url && String(row.original_url).trim();
    const url = ext ? ext : '';

    await db.run(
      `UPDATE news SET views = COALESCE(views,0) + 1 WHERE id = ?`,
      row.id
    );
    await db.run(`INSERT INTO view_events (news_id) VALUES (?)`, row.id);

    res.status(200).json({
      id: row.id,
      slug: row.slug,
      baslik: row.title || '',
      kategori: row.category_name || 'Genel',
      kategori_slug: row.category_slug || '',
      kaynak: row.source_name || row.author_username || '',
      tarih: row.published_at || row.created_at || null,
      gorsel_url,
      icerik: row.content || '',
      ozet: row.summary || '',
      url
    });
  } catch (e) {
    next(e);
  }
}

/**
 * Eski frontend uyumu: düz JSON dizi [{ gorsel_url, baslik, kaynak, tarih, url }]
 * GET /api/haberler?sayfa=1&kategori=Spor ...
 */
async function listPublishedLegacyFlat(req, res, next) {
  try {
    const page = Math.max(
      1,
      parseInt(req.query.sayfa, 10) || parseInt(req.query.page, 10) || 1
    );
    const limit = Math.min(
      200,
      Math.max(1, parseInt(req.query.limit, 10) || 20)
    );
    const offset = (page - 1) * limit;

    const rawCat =
      req.query.kategori != null
        ? String(req.query.kategori)
        : req.query.category != null
          ? String(req.query.category)
          : '';

    let categorySlug = '';
    if (rawCat.trim()) {
      const t = rawCat.trim();
      if (/^[a-z0-9-]+$/i.test(t) && !/[ğüşıöçĞÜŞİÖÇ]/.test(t)) {
        categorySlug = t.toLowerCase();
      } else {
        categorySlug = slugify(t, {
          lower: true,
          strict: true,
          locale: 'tr',
          trim: true
        });
      }
    }

    const conditions = ["n.status = 'published'"];
    const params = [];
    if (categorySlug) {
      conditions.push('c.slug = ?');
      params.push(categorySlug);
    }
    const where = `WHERE ${conditions.join(' AND ')}`;

    const rows = await db.all(
      `
      SELECT n.id, n.title, n.slug, n.cover_image, n.published_at, n.created_at,
             n.original_url, n.source_name, u.username AS author_username,
             c.name AS category_name, c.slug AS category_slug
      FROM news n
      LEFT JOIN categories c ON c.id = n.category_id
      LEFT JOIN users u ON u.id = n.author_id
      ${where}
      ORDER BY datetime(COALESCE(n.published_at, n.created_at)) DESC
      LIMIT ? OFFSET ?
    `,
      ...params,
      limit,
      offset
    );

    const { siteOrigin, apiOrigin } = legacyOrigins(req);

    const legacy = rows.map((row) => {
      const gorsel_url = legacyCoverAbsUrl(apiOrigin, row.cover_image);
      const tarih = row.published_at || row.created_at || null;
      const ext = row.original_url && String(row.original_url).trim();
      const url =
        ext ||
        `${siteOrigin}/detay.html?id=${encodeURIComponent(String(row.id))}`;
      return {
        id: row.id,
        slug: row.slug,
        kategori: row.category_name || '',
        kategori_slug: row.category_slug || '',
        gorsel_url,
        baslik: row.title || '',
        kaynak: row.source_name || row.author_username || '',
        tarih,
        url
      };
    });

    res.status(200).json(legacy);
  } catch (e) {
    next(e);
  }
}

async function detailBySlug(req, res, next) {
  try {
    const { slug } = req.params;
    const row = await db.get(
      `
        SELECT n.*, c.name AS category_name, c.slug AS category_slug,
          c.color AS category_color,
          u.username AS author_username
        FROM news n
        LEFT JOIN categories c ON c.id = n.category_id
        LEFT JOIN users u ON u.id = n.author_id
        WHERE n.slug = ?
      `,
      slug
    );

    if (!row) {
      throw new AppError(404, 'Haber bulunamadı', 'NOT_FOUND');
    }
    if (row.status !== 'published') {
      throw new AppError(404, 'Haber bulunamadı', 'NOT_FOUND');
    }

    await db.run(`UPDATE news SET views = COALESCE(views,0) + 1 WHERE id = ?`, row.id);
    await db.run(`INSERT INTO view_events (news_id) VALUES (?)`, row.id);

    const [withTags] = await attachTags([row]);
    const out = {
      ...withTags,
      is_featured: !!withTags.is_featured
    };

    ok(res, out);
  } catch (e) {
    next(e);
  }
}

async function deleteNews(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id))
      throw new AppError(400, 'Geçersiz haber kimliği', 'BAD_REQUEST');
    const info = await db.run('DELETE FROM news WHERE id = ?', id);
    if (info.changes === 0) {
      throw new AppError(404, 'Haber bulunamadı', 'NOT_FOUND');
    }
    ok(res, { deleted: id });
  } catch (e) {
    next(e);
  }
}

async function createNews(req, res, next) {
  try {
    const payload = normalizeNewsPayload(req.body);
    const { source_name, original_url } = pickSourceFields(req.body);
    const slug = await ensureUniqueSlug(newsSlug(payload.title));
    let published_at = null;
    if (payload.status === 'published') {
      const r = await db.get(`SELECT datetime('now') AS d`);
      published_at = r.d;
    }

    const nid = await db.transaction(async (tx) => {
      const info = await tx.run(
        `
        INSERT INTO news (
          title, slug, summary, content, cover_image,
          category_id, author_id, status, views, is_featured, published_at, updated_at,
          original_url, source_name
        ) VALUES (
          @title, @slug, @summary, @content, @cover_image,
          @category_id, @author_id, @status, 0, @is_featured, @published_at, datetime('now'),
          @original_url, @source_name
        )
      `,
        {
          '@title': payload.title,
          '@slug': slug,
          '@summary': payload.summary,
          '@content': payload.content,
          '@cover_image': payload.cover_image,
          '@category_id': payload.category_id,
          '@author_id': req.user.id,
          '@status': payload.status,
          '@is_featured': payload.is_featured,
          '@published_at': published_at,
          '@original_url': original_url,
          '@source_name': source_name
        }
      );

      await saveNewsTags(tx, info.lastInsertRowid, payload.tag_ids);
      return info.lastInsertRowid;
    });

    const fresh = await db.get(
      `
      SELECT n.*, c.name AS category_name, c.slug AS category_slug FROM news n
      LEFT JOIN categories c ON c.id = n.category_id
      WHERE n.id = ?
      `,
      nid
    );
    const [item] = await attachTags([fresh]);
    ok(res, { ...item, is_featured: !!item.is_featured }, 201);
  } catch (e) {
    next(e);
  }
}

async function updateNews(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id))
      throw new AppError(400, 'Geçersiz haber kimliği', 'BAD_REQUEST');
    const existing = await db.get('SELECT * FROM news WHERE id = ?', id);
    if (!existing) {
      throw new AppError(404, 'Haber bulunamadı', 'NOT_FOUND');
    }

    const b = req.body || {};
    let categoryRaw =
      b.category_id !== undefined ? b.category_id : existing.category_id;
    if (
      categoryRaw === '' ||
      categoryRaw === undefined ||
      categoryRaw === null
    ) {
      categoryRaw = null;
    }

    let tagIds =
      b.tag_ids !== undefined
        ? Array.isArray(b.tag_ids)
          ? b.tag_ids.map((t) => parseInt(t, 10)).filter((n) => !Number.isNaN(n))
          : []
        : (
          await db.all('SELECT tag_id FROM news_tags WHERE news_id = ?', id)
        ).map((r) => r.tag_id);

    const mergedBody = {
      title: b.title !== undefined ? b.title : existing.title,
      summary: b.summary !== undefined ? b.summary : existing.summary,
      content: b.content !== undefined ? b.content : existing.content,
      cover_image:
        b.cover_image !== undefined ? b.cover_image : existing.cover_image,
      category_id: categoryRaw,
      tag_ids: tagIds,
      status: b.status !== undefined ? b.status : existing.status,
      is_featured:
        b.is_featured !== undefined ? b.is_featured : !!existing.is_featured
    };

    const payload = normalizeNewsPayload(mergedBody);

    let slugFinal = existing.slug;
    if (b.title !== undefined) {
      slugFinal = await ensureUniqueSlug(newsSlug(payload.title), id);
    }

    let published_at = existing.published_at;
    if (payload.status === 'published' && !published_at) {
      const r = await db.get(`SELECT datetime('now') AS d`);
      published_at = r.d;
    }

    await db.transaction(async (tx) => {
      await tx.run(
        `
      UPDATE news SET
        title = @title,
        slug = @slug,
        summary = @summary,
        content = @content,
        cover_image = @cover_image,
        category_id = @category_id,
        status = @status,
        is_featured = @is_featured,
        published_at = @published_at,
        updated_at = datetime('now')
      WHERE id = @id
      `,
        {
          '@id': id,
          '@title': payload.title,
          '@slug': slugFinal,
          '@summary': payload.summary,
          '@content': payload.content,
          '@cover_image': payload.cover_image,
          '@category_id': payload.category_id,
          '@status': payload.status,
          '@is_featured': payload.is_featured,
          '@published_at': published_at
        }
      );

      await saveNewsTags(tx, id, payload.tag_ids);
    });

    const fresh = await db.get(
      `
      SELECT n.*, c.name AS category_name, c.slug AS category_slug FROM news n
      LEFT JOIN categories c ON c.id = n.category_id WHERE n.id = ?
      `,
      id
    );
    const [item] = await attachTags([fresh]);
    ok(res, { ...item, is_featured: !!item.is_featured });
  } catch (e) {
    next(e);
  }
}

module.exports = {
  listPublished,
  listPublishedLegacyFlat,
  detailLegacyById,
  featured,
  adminAll,
  detailBySlug,
  deleteNews,
  createNews,
  updateNews
};
