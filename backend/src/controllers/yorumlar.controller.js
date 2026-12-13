const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/response');

const ALLOWED_STATUS = ['bekliyor', 'onaylandi', 'reddedildi'];

async function listAll(req, res, next) {
  try {
    const rows = await db.all(
      `
      SELECT id, haber_id, haber_baslik, ad, email, yorum, durum, created_at
      FROM yorumlar
      ORDER BY datetime(created_at) DESC, id DESC
      `
    );
    ok(res, rows);
  } catch (e) {
    next(e);
  }
}

async function createGuest(req, res, next) {
  try {
    const b = req.body || {};
    const haber_id =
      b.haber_id !== undefined && b.haber_id !== null && String(b.haber_id).trim() !== ''
        ? parseInt(b.haber_id, 10)
        : null;
    const hid = Number.isNaN(haber_id) ? null : haber_id;
    const haber_baslik =
      b.haber_baslik != null ? String(b.haber_baslik).slice(0, 500) : '';
    const ad = b.ad != null ? String(b.ad).trim() : '';
    const email = b.email != null ? String(b.email).trim().slice(0, 254) : '';
    const yorum = b.yorum != null ? String(b.yorum).trim() : '';
    if (!ad || !yorum) {
      throw new AppError(400, 'Ad ve yorum gerekli', 'BAD_REQUEST');
    }

    const info = await db.run(
      `
      INSERT INTO yorumlar (haber_id, haber_baslik, ad, email, yorum, durum)
      VALUES (?, ?, ?, ?, ?, 'bekliyor')
      `,
      hid || 0,
      haber_baslik,
      ad,
      email,
      yorum
    );

    ok(res, { basari: true, id: info.lastInsertRowid }, 201);
  } catch (e) {
    next(e);
  }
}

async function updateDurum(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new AppError(400, 'Geçersiz yorum kimliği', 'BAD_REQUEST');
    }
    const durumRaw = req.body && req.body.durum != null ? String(req.body.durum) : '';
    if (!ALLOWED_STATUS.includes(durumRaw)) {
      throw new AppError(400, 'Geçersiz durum', 'BAD_REQUEST');
    }
    const info = await db.run(
      `UPDATE yorumlar SET durum = ? WHERE id = ?`,
      durumRaw,
      id
    );
    if (info.changes === 0) {
      throw new AppError(404, 'Yorum bulunamadı', 'NOT_FOUND');
    }
    ok(res, { basari: true, id, durum: durumRaw });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new AppError(400, 'Geçersiz yorum kimliği', 'BAD_REQUEST');
    }
    const info = await db.run(`DELETE FROM yorumlar WHERE id = ?`, id);
    if (info.changes === 0) {
      throw new AppError(404, 'Yorum bulunamadı', 'NOT_FOUND');
    }
    ok(res, { basari: true, deleted: id });
  } catch (e) {
    next(e);
  }
}

module.exports = {
  listAll,
  createGuest,
  updateDurum,
  remove
};
