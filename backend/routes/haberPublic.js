/**
 * saha.db (better-sqlite3) — site içi haber listesi ve detay
 * GET /haber       → liste (JSON)
 * GET /haber/:id   → detay (JSON) veya haber-detay.html (HTML)
 * GET /api/haber/:id → önce saha.db, yoksa database.sqlite (portal)
 */
const path = require('path');
const express = require('express');
const db = require('../db');

const router = express.Router();
const HABER_DETAY_PAGE = path.join(
  __dirname,
  '..',
  '..',
  'news-portal',
  'haber-detay.html'
);

let portalDbReady;

function getPortalDb() {
  if (!portalDbReady) {
    const portalDb = require('../src/config/database');
    portalDbReady = portalDb.init().then(() => portalDb);
  }
  return portalDbReady;
}

function ensureReadableDb() {
  if (!db || typeof db.prepare !== 'function') {
    const err = new Error('saha.db kullanılamıyor (better-sqlite3 gerekli)');
    err.statusCode = 503;
    throw err;
  }
  const cols = db.prepare('PRAGMA table_info(news)').all().map((c) => c.name);
  if (!cols.includes('category_slug')) {
    db.exec('ALTER TABLE news ADD COLUMN category_slug TEXT');
  }
}

function wantsJson(req) {
  if (req.query.format === 'json') return true;
  if (req.query.format === 'html') return false;
  const accept = req.headers.accept || '';
  return accept.includes('application/json') && !accept.includes('text/html');
}

function mapRow(row) {
  if (!row) return null;
  const img = row.image_url || row.image || row.cover_image || '';
  const tarih = row.date || row.published_at || row.created_at || null;
  const categorySlug = row.category_slug || '';
  return {
    id: row.id,
    title: row.title || '',
    summary: row.summary || '',
    content: row.content || '',
    image_url: img,
    image: img,
    source: row.source || row.source_name || '',
    source_name: row.source || row.source_name || '',
    category_slug: categorySlug,
    category: categorySlug,
    date: tarih,
    published_at: tarih,
    link: row.link || row.original_url || null,
    slug: row.slug || null,
    created_at: row.created_at
  };
}

async function getHaberFromPortalDb(id) {
  try {
    const portalDb = await getPortalDb();
    return portalDb.get(
      `
      SELECT n.id, n.title, n.slug, n.summary, n.content, n.cover_image,
             n.published_at, n.created_at, n.source_name, n.original_url
      FROM news n
      WHERE n.id = ? AND n.status = 'published'
    `,
      id
    );
  } catch (e) {
    console.warn('[haberPublic] portal DB:', e.message);
    return null;
  }
}

function getHaberById(id) {
  ensureReadableDb();
  return db
    .prepare(
      `
      SELECT id, title, content, summary, image_url, image, date,
             source, link, created_at, published_at, slug
      FROM news
      WHERE id = ?
    `
    )
    .get(id);
}

async function resolveHaberRow(id) {
  try {
    ensureReadableDb();
    const sahaRow = getHaberById(id);
    if (sahaRow) return sahaRow;
  } catch (_) {
    /* saha.db yok veya kayıt bulunamadı — portal DB dene */
  }
  return getHaberFromPortalDb(id);
}

/** GET /haber — son haberler */
router.get('/haber', (req, res) => {
  try {
    ensureReadableDb();
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const category = String(req.query.category || '')
      .trim()
      .toLowerCase();
    const params = [];
    let where = 'WHERE COALESCE(is_published, 1) = 1';
    if (category) {
      where += ' AND lower(COALESCE(category_slug, \'\')) = ?';
      params.push(category);
    }
    params.push(limit);
    const rows = db
      .prepare(
        `
        SELECT id, title, content, summary, image_url, image, date,
               source, link, created_at, published_at, slug, category_slug
        FROM news
        ${where}
        ORDER BY datetime(COALESCE(date, published_at, created_at)) DESC
        LIMIT ?
      `
      )
      .all(...params);

    res.json({
      success: true,
      data: rows.map(mapRow)
    });
  } catch (e) {
    const code = e.statusCode || 500;
    res.status(code).json({
      success: false,
      message: e.message || 'Haber listesi alınamadı'
    });
  }
});

async function sendHaberJson(req, res) {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    return res.status(400).json({ success: false, message: 'Geçersiz id' });
  }
  try {
    const row = await resolveHaberRow(id);
    if (!row) {
      return res.status(404).json({ success: false, message: 'Haber bulunamadı' });
    }
    res.json({ success: true, data: mapRow(row) });
  } catch (e) {
    const code = e.statusCode || 500;
    res.status(code).json({
      success: false,
      message: e.message || 'Haber alınamadı'
    });
  }
}

/** GET /api/haber/:id — saha.db veya portal DB */
router.get('/api/haber/:id', sendHaberJson);

/** GET /haber/:id — portal detay veya JSON */
router.get('/haber/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    return res.status(400).json({ success: false, message: 'Geçersiz id' });
  }

  if (!wantsJson(req)) {
    const fs = require('fs');
    if (fs.existsSync(HABER_DETAY_PAGE)) {
      return res.redirect(
        302,
        `/haber-detay.html?id=${encodeURIComponent(String(id))}`
      );
    }
    return res.status(404).send('haber-detay.html bulunamadı');
  }

  return sendHaberJson(req, res);
});

module.exports = router;
