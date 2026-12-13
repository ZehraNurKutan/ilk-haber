const db = require('../db');
const { findNewsRowByParam } = require('../utils/newsLookup');
const { summarizeNews, generateTagsForNews } = require('../services/newsAIService');

async function summarize(req, res) {
  try {
    const row = findNewsRowByParam(req.params.id);
    if (!row) return res.status(404).json({ error: 'Haber bulunamadı.' });

    const { summary, cached } = await summarizeNews(row);
    if (!cached) {
      db.prepare('UPDATE news SET summary = ? WHERE id = ?').run(summary, row.id);
    }
    return res.json({ summary });
  } catch (err) {
    console.error('Özetleme hatası:', err.message);
    const msg = err.message || 'Özet oluşturulamadı.';
    const status = /içeriği boş/i.test(msg) ? 400 : 500;
    return res.status(status).json({ error: msg });
  }
}

async function generateTags(req, res) {
  try {
    const row = findNewsRowByParam(req.params.id);
    if (!row) return res.status(404).json({ error: 'Haber bulunamadı.' });

    const tagsArray = await generateTagsForNews(row);
    db.prepare('UPDATE news SET tags = ? WHERE id = ?').run(JSON.stringify(tagsArray), row.id);
    return res.json({ tags: tagsArray });
  } catch (err) {
    console.error('Etiket üretme hatası:', err.message);
    const msg = err.message || 'Etiket oluşturulamadı.';
    const status = /içeriği boş/i.test(msg) ? 400 : 500;
    return res.status(status).json({ error: msg });
  }
}

module.exports = { summarize, generateTags };
