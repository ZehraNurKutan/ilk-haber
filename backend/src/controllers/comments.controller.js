const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/response');

async function adminList(req, res, next) {
  try {
    const limit = Math.min(
      500,
      Math.max(1, parseInt(req.query.limit, 10) || 200)
    );
    const rows = await db.all(
      `
      SELECT c.id, c.news_id, c.user_id, c.parent_id, c.content, c.status, c.created_at,
        u.username AS author_username,
        n.title AS news_title,
        n.slug AS news_slug
      FROM comments c
      LEFT JOIN users u ON u.id = c.user_id
      LEFT JOIN news n ON n.id = c.news_id
      ORDER BY datetime(c.created_at) DESC, c.id DESC
      LIMIT ?
      `,
      limit
    );
    ok(res, rows);
  } catch (e) {
    next(e);
  }
}

async function listForNews(req, res, next) {
  try {
    const newsId = parseInt(req.params.newsId, 10);
    const rows = await db.all(
      `
      SELECT c.id, c.news_id, c.user_id, c.parent_id, c.content,
        c.created_at, u.username, u.avatar
      FROM comments c
      LEFT JOIN users u ON u.id = c.user_id
      WHERE c.news_id = ? AND c.status = 'approved'
      ORDER BY c.created_at ASC, c.id ASC
      `,
      newsId
    );
    ok(res, rows);
  } catch (e) {
    next(e);
  }
}

async function create(req, res, next) {
  try {
    const newsId = parseInt(req.params.newsId, 10);
    const news = await db.get(`SELECT id FROM news WHERE id = ?`, newsId);
    if (!news) throw new AppError(404, 'Haber bulunamadı', 'NOT_FOUND');

    const { content, parent_id } = req.body || {};
    if (!content || !String(content).trim()) {
      throw new AppError(400, 'content zorunludur', 'BAD_REQUEST');
    }

    let parentIdOk = null;
    if (parent_id != null) {
      parentIdOk = parseInt(parent_id, 10);
      const p = await db.get(
        `
        SELECT id FROM comments WHERE id = ? AND news_id = ?
      `,
        parentIdOk,
        newsId
      );
      if (!p) throw new AppError(400, 'Üst yorum bulunamadı', 'BAD_REQUEST');
    }

    const info = await db.run(
      `
      INSERT INTO comments (news_id, user_id, parent_id, content)
      VALUES (?, ?, ?, ?)
      `,
      newsId,
      req.user.id,
      parentIdOk,
      String(content).trim()
    );

    const row = await db.get(
      `
      SELECT c.*, u.username FROM comments c LEFT JOIN users u ON u.id = c.user_id
      WHERE c.id = ?
      `,
      info.lastInsertRowid
    );

    ok(res, row, 201);
  } catch (e) {
    next(e);
  }
}

async function setStatus(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const { status } = req.body || {};
    if (!status || !['pending', 'approved', 'rejected'].includes(status)) {
      throw new AppError(400, 'Geçersiz status', 'BAD_REQUEST');
    }
    const info = await db.run(`UPDATE comments SET status = ? WHERE id = ?`, status, id);
    if (info.changes === 0)
      throw new AppError(404, 'Yorum bulunamadı', 'NOT_FOUND');
    ok(res, { id, status });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const row = await db.get(`SELECT * FROM comments WHERE id = ?`, id);
    if (!row) throw new AppError(404, 'Yorum bulunamadı', 'NOT_FOUND');

    const isAdmin = req.user.role === 'admin';
    const isOwner = row.user_id === req.user.id;

    if (!isAdmin && !isOwner) {
      throw new AppError(403, 'Bu yorumu silemezsiniz', 'FORBIDDEN');
    }

    await db.run(`DELETE FROM comments WHERE id = ?`, id);
    ok(res, { deleted: id });
  } catch (e) {
    next(e);
  }
}

module.exports = {
  adminList,
  listForNews,
  create,
  setStatus,
  remove
};
