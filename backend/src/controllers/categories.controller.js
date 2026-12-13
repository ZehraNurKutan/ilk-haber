const slugifyFn = require('slugify');
const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/response');

function catSlug(name) {
  return slugifyFn(String(name || ''), {
    lower: true,
    strict: true,
    locale: 'tr',
    trim: true
  });
}

async function ensureUniqueSlug(base, excludeId = null) {
  let slug = base || 'kategori';
  let n = 0;
  while (n < 1000) {
    const s = n === 0 ? slug : `${slug}-${n}`;
    const clash = excludeId
      ? await db.get(
          'SELECT id FROM categories WHERE slug = ? AND id != ?',
          s,
          excludeId
        )
      : await db.get('SELECT id FROM categories WHERE slug = ?', s);
    if (!clash) return s;
    n += 1;
  }
  return `${slug}-${Date.now()}`;
}

function constraintErr(e) {
  return (
    (e.code && String(e.code).includes('SQLITE_CONSTRAINT')) ||
    String(e.message).includes('UNIQUE')
  );
}

async function list(req, res, next) {
  try {
    const rows = await db.all(
      `
      SELECT c.*,
        (SELECT COUNT(*) FROM news n WHERE n.category_id = c.id AND n.status = 'published') AS published_news_count
      FROM categories c
      ORDER BY c.name COLLATE NOCASE ASC
      `
    );
    ok(res, rows);
  } catch (e) {
    next(e);
  }
}

async function detail(req, res, next) {
  try {
    const { slug } = req.params;
    const cat = await db.get(`SELECT * FROM categories WHERE slug = ?`, slug);
    if (!cat) throw new AppError(404, 'Kategori bulunamadı', 'NOT_FOUND');

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );
    const offset = (page - 1) * limit;

    const total = (
      await db.get(
        `
      SELECT COUNT(*) AS c FROM news WHERE category_id = ? AND status = 'published'
      `,
        cat.id
      )
    ).c;

    const items = await db.all(
      `
      SELECT id, title, slug, summary, cover_image, views, published_at, created_at
      FROM news WHERE category_id = ? AND status = 'published'
      ORDER BY datetime(COALESCE(published_at, created_at)) DESC
      LIMIT ? OFFSET ?
      `,
      cat.id,
      limit,
      offset
    );

    ok(res, {
      category: cat,
      news: {
        items,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      }
    });
  } catch (e) {
    next(e);
  }
}

async function create(req, res, next) {
  try {
    const { name, color } = req.body || {};
    if (!name)
      throw new AppError(400, 'name zorunludur', 'BAD_REQUEST');
    const slug = await ensureUniqueSlug(catSlug(req.body.slug || name));
    const col = color && String(color).trim() ? String(color).trim() : '#e63946';

    await db.run(
      `
      INSERT INTO categories (name, slug, color) VALUES (@name, @slug, @color)
    `,
      {
        '@name': String(name),
        '@slug': slug,
        '@color': col
      }
    );

    const row = await db.get(`SELECT * FROM categories WHERE slug = ?`, slug);
    ok(res, row, 201);
  } catch (e) {
    if (constraintErr(e))
      return next(new AppError(409, 'Kategori zaten kayıtlı', 'CONFLICT'));
    return next(e);
  }
}

async function update(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id))
      throw new AppError(400, 'Geçersiz kimlik', 'BAD_REQUEST');
    const cur = await db.get(`SELECT * FROM categories WHERE id = ?`, id);
    if (!cur) throw new AppError(404, 'Kategori bulunamadı', 'NOT_FOUND');

    const name =
      req.body.name !== undefined ? String(req.body.name) : cur.name;
    let slug =
      req.body.slug !== undefined
        ? await ensureUniqueSlug(catSlug(req.body.slug), id)
        : cur.slug;
    if (req.body.name !== undefined && req.body.slug === undefined) {
      slug = await ensureUniqueSlug(catSlug(name), id);
    }

    const color =
      req.body.color !== undefined ? String(req.body.color) : cur.color;

    try {
      await db.run(
        `
        UPDATE categories SET name = ?, slug = ?, color = ?
        WHERE id = ?
      `,
        name,
        slug,
        color,
        id
      );
    } catch (e) {
      if (constraintErr(e)) {
        return next(
          new AppError(409, 'Kategori slug veya isim çakışması', 'CONFLICT')
        );
      }
      throw e;
    }

    ok(res, await db.get(`SELECT * FROM categories WHERE id = ?`, id));
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id))
      throw new AppError(400, 'Geçersiz kimlik', 'BAD_REQUEST');
    const info = await db.run(`DELETE FROM categories WHERE id = ?`, id);
    if (info.changes === 0) {
      throw new AppError(404, 'Kategori bulunamadı', 'NOT_FOUND');
    }
    ok(res, { deleted: id });
  } catch (e) {
    next(e);
  }
}

module.exports = { list, detail, create, update, remove };
