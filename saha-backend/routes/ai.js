const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

router.post('/summarize', async (req, res) => {
  const { title, content } = req.body;
  if (!content || content.trim().length < 50) {
    return res.status(400).json({ error: 'Metin cok kisa.' });
  }
  try {
    const prompt = `Sen SAHA spor haber AI asistanisin. Turkce yaz.
Haberi ozetle:
BASLIK: ${title}
ICERIK: ${content}

Format:
OZET: (2-3 cumle)
ANA NOKTALAR:
- madde 1
- madde 2
- madde 3
ONEMI: (1 cumle)`;

    const result = await model.generateContent(prompt);
    const summary = result.response.text();
    res.json({ success: true, summary, model: 'gemini-1.5-flash' });
  } catch (error) {
    console.error('Gemini error:', error.message);
    res.status(500).json({ error: 'AI servisi yanit vermedi.' });
  }
});

router.post('/tags', async (req, res) => {
  const { content } = req.body;
  if (!content) return res.status(400).json({ error: 'Icerik bos.' });
  try {
    const prompt = `Bu spor haberinden 5 Turkce anahtar kelime uret. Sadece virgülle ayrilmis kelimeler yaz: ${content}`;
    const result = await model.generateContent(prompt);
    const tags = result.response.text().split(',').map(t => t.trim()).filter(Boolean);
    res.json({ success: true, tags });
  } catch (error) {
    res.status(500).json({ error: 'Etiket uretilemedi.' });
  }
});

router.post('/sentiment', async (req, res) => {
  const { content } = req.body;
  if (!content) return res.status(400).json({ error: 'Icerik bos.' });
  try {
    const prompt = `Duygu analizi yap. SADECE JSON yaz: {"sentiment":"pozitif veya negatif veya notr","score":0-100,"reason":"kisa aciklama"}
Haber: ${content}`;
    const result = await model.generateContent(prompt);
    let raw = result.response.text().trim().replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(raw);
    res.json({ success: true, ...parsed });
  } catch (error) {
    res.status(500).json({ error: 'Duygu analizi yapilamadi.' });
  }
});

module.exports = router;