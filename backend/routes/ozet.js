const express = require('express');
const Groq = require('groq-sdk');

const router = express.Router();

const MODEL_ID =
  process.env.GROQ_OZET_MODEL || 'openai/gpt-oss-120b';

function stripHtml(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickContent(body) {
  if (!body || typeof body !== 'object') return '';
  const raw =
    body.content ??
    body.icerik ??
    body.metin ??
    '';
  const text = stripHtml(raw);
  if (text) return text.slice(0, 12000);
  const baslik = body.baslik != null ? String(body.baslik).trim() : '';
  return baslik;
}

router.post('/ozet', async (req, res) => {
  const apiKey = String(process.env.GROQ_API_KEY || '').trim();
  if (!apiKey || apiKey.length < 10) {
    return res.status(503).json({
      hata:
        'Geçerli GROQ_API_KEY tanımlı değil — backend/.env dosyasına Groq anahtarınızı yazın'
    });
  }

  const content = pickContent(req.body || {});
  if (!content) {
    return res.status(400).json({
      hata: 'content (haber içeriği) gerekli'
    });
  }

  const prompt = `Aşağıdaki haberi Türkçe olarak 3 kısa cümleyle özetle. Sadece özeti yaz, başka açıklama ekleme:\n\n${content}`;

  try {
    const groq = new Groq({ apiKey });
    const completion = await groq.chat.completions.create({
      model: MODEL_ID,
      max_tokens: 800,
      temperature: 0.4,
      reasoning_effort: 'low',
      messages: [
        {
          role: 'system',
          content:
            'Sen Türkçe haber özetleyicisisin. Kısa, net ve tarafsız özetler yaz.'
        },
        { role: 'user', content: prompt }
      ]
    });

    const raw =
      completion &&
      completion.choices &&
      completion.choices[0] &&
      completion.choices[0].message &&
      completion.choices[0].message.content;

    const ozet = raw != null ? String(raw).trim() : '';

    if (!ozet) {
      return res.status(500).json({ hata: 'Özet oluşturulamadı (boş yanıt)' });
    }

    return res.json({ ozet, model: MODEL_ID });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[POST /api/ozet] Groq hata:', err.message);
    return res.status(500).json({
      hata: 'Özet alınamadı: ' + (err.message || 'bilinmeyen hata')
    });
  }
});

module.exports = router;
