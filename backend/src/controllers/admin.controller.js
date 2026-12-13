const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/response');

async function stats(req, res, next) {
  try {
    const newsTotal = (await db.get(`SELECT COUNT(*) AS c FROM news`)).c;
    const usersTotal = (await db.get(`SELECT COUNT(*) AS c FROM users`)).c;
    const commentsTotal = (await db.get(`SELECT COUNT(*) AS c FROM comments`)).c;
    const viewsToday = (
      await db.get(
        `
      SELECT COUNT(*) AS c FROM view_events
      WHERE date(created_at) = date('now')
      `
      )
    ).c;
    ok(res, {
      newsTotal,
      usersTotal,
      commentsTotal,
      viewsToday,
      pendingComments: (await db.get(
        `SELECT COUNT(*) AS c FROM comments WHERE status='pending'`
      )).c
    });
  } catch (e) {
    next(e);
  }
}

async function listUsers(req, res, next) {
  try {
    const rows = await db.all(
      `
      SELECT id, username, email, role, avatar, created_at
      FROM users
      ORDER BY datetime(created_at) DESC, id DESC
      `
    );
    const out = rows.map((r) => ({
      id: r.id,
      ad: r.username,
      email: r.email,
      rol: r.role,
      created_at: r.created_at
    }));
    ok(res, out);
  } catch (e) {
    next(e);
  }
}

async function deleteUser(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      throw new AppError(400, 'Geçersiz kullanıcı kimliği', 'BAD_REQUEST');
    }
    const row = await db.get(
      `SELECT id, role FROM users WHERE id = ?`,
      id
    );
    if (!row) {
      throw new AppError(404, 'Kullanıcı bulunamadı', 'NOT_FOUND');
    }
    if (String(row.role) === 'admin') {
      throw new AppError(403, 'Admin hesabı silinemez', 'FORBIDDEN');
    }
    if (row.id === req.user.id) {
      throw new AppError(403, 'Oturum açmış kullanıcıyı silemezsiniz', 'FORBIDDEN');
    }
    await db.run(`DELETE FROM users WHERE id = ?`, id);
    ok(res, { basari: true, deleted: id });
  } catch (e) {
    next(e);
  }
}

module.exports = { stats, listUsers, deleteUser };
