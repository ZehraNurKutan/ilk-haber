const slugifyFn = require('slugify');
const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/response');

function tagSlug(name) {
  return slugifyFn(String(name || ''), {
    lower: true,
    strict: true,
    locale: 'tr',
    trim: true
  });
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
      `SELECT * FROM tags ORDER BY name COLLATE NOCASE`
    );
    ok(res, rows);
  } catch (e) {
    next(e);
  }
}

async function create(req, res, next) {
  try {
    const { name } = req.body || {};
    if (!name) throw new AppError(400, 'name zorunludur', 'BAD_REQUEST');
    const slug = req.body.slug ? tagSlug(req.body.slug) : tagSlug(name);

    const exists = await db.get(`SELECT id FROM tags WHERE slug = ?`, slug);
    if (exists)
      throw new AppError(409, 'Slug zaten kullanılıyor', 'CONFLICT');

    const info = await db.run(
      `INSERT INTO tags (name, slug) VALUES (@name, @slug)`,
      { '@name': String(name), '@slug': slug }
    );
    ok(
      res,
      await db.get(`SELECT * FROM tags WHERE id = ?`, info.lastInsertRowid),
      201
    );
  } catch (e) {
    if (constraintErr(e))
      return next(new AppError(409, 'Etiket zaten kayıtlı', 'CONFLICT'));
    return next(e);
  }
}

async function remove(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const info = await db.run(`DELETE FROM tags WHERE id = ?`, id);
    if (info.changes === 0)
      throw new AppError(404, 'Etiket bulunamadı', 'NOT_FOUND');
    ok(res, { deleted: id });
  } catch (e) {
    next(e);
  }
}

module.exports = { list, create, remove };
