const db = require('../db');

/**
 * URL parametresi sayısal id veya slug olabilir; önce id dener.
 */
function findNewsRowByParam(param) {
  const p = String(param || '').trim();
  if (/^\d+$/.test(p)) {
    const byId = db.prepare('SELECT id, slug, content, summary, tags FROM news WHERE id = ?').get(Number(p));
    if (byId) return byId;
  }
  return db.prepare('SELECT id, slug, content, summary, tags FROM news WHERE slug = ?').get(p);
}

module.exports = { findNewsRowByParam };
