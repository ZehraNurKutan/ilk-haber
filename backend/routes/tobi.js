const express = require('express');
const router = express.Router();
const Groq = require('groq-sdk');
const db = require('../src/config/database');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || ''
});

function sahaBasliklari(limit) {
  try {
    const saha = require('../db');
    if (!saha || typeof saha.prepare !== 'function') return [];
    const rows = saha
      .prepare(
        `SELECT title FROM news
         WHERE COALESCE(is_published, 1) = 1
           AND title IS NOT NULL AND trim(title) != ''
         ORDER BY datetime(COALESCE(date, published_at, created_at)) DESC
         LIMIT ?`
      )
      .all(limit);
    return rows.map((r) => r.title).filter(Boolean);
  } catch {
    return [];
  }
}

async function sonHaberBasliklari(limit) {
  try {
    const rows = await db.all(
      `SELECT title FROM news WHERE status = 'published'
       ORDER BY datetime(COALESCE(published_at, created_at)) DESC
       LIMIT ?`,
      limit
    );
    const titles = (rows || []).map((r) => r.title).filter(Boolean);
    if (titles.length) return titles;
  } catch {
    /* portal tablosu boşsa saha.db */
  }
  return sahaBasliklari(limit);
}

router.post('/tobi', async (req, res) => {
  const soru = req.body && req.body.soru;
  if (!soru || String(soru).trim() === '') {
    return res.status(400).json({ hata: 'Soru gerekli' });
  }

  if (!process.env.GROQ_API_KEY || String(process.env.GROQ_API_KEY).trim() === '') {
    return res.status(503).json({ hata: 'Sunucuda GROQ_API_KEY tanımlı değil' });
  }

  try {
    const titles = await sonHaberBasliklari(35);
    const haberCtx =
      titles.length > 0
        ? `\nSitede şu an öne çıkan yayında haber başlıkları (bunlara dayanarak yanıt ver):\n${titles.map((t) => `- ${t}`).join('\n')}\n`
        : '\nŞu an veritabanında listelenecek haber başlığı yok; genel bilgine göre kısa yanıt ver.\n';

    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_OZET_MODEL || 'openai/gpt-oss-120b',
      max_tokens: 800,
      reasoning_effort: 'low',
      messages: [
        {
          role: 'system',
          content: `Sen Tobi'sin. "İlk Haber" adlı Türk haber sitesinin yapay zeka asistanısın. 
Türkçe cevap ver. Kısa, net ve samimi ol. 
Haberler, gündem, spor, ekonomi, teknoloji hakkında sorulara cevap ver.
Yukarıdaki başlıklar İlk Haber sitesinin gerçek içeriğidir; uygunsa bunlara atıf yap ("İlk Haber'deki haberlere göre…" gibi).
Emoji kullanabilirsin ama abartma. Maksimum 3-4 cümle cevap ver.${haberCtx}`
        },
        {
          role: 'user',
          content: String(soru).slice(0, 2000)
        }
      ]
    });

    const raw =
      completion &&
      completion.choices &&
      completion.choices[0] &&
      completion.choices[0].message &&
      completion.choices[0].message.content;

    const cevap = raw != null ? String(raw).trim() : '';
    if (!cevap) {
      return res.status(500).json({ hata: 'Boş yanıt' });
    }

    res.json({ cevap });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[tobi]', err.message);
    res.status(500).json({ hata: err.message || 'Groq isteği başarısız' });
  }
});

module.exports = router;
