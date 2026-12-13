const express = require('express');
const Anthropic = require('@anthropic-ai/sdk');
const { ok, fail } = require('../utils/response');

const router = express.Router();

const MODEL_ID = 'claude-sonnet-4-20250514';

const SYSTEM_PROMPT =
  'Sen Türkçe bir haber asistanısın. ' +
  'Kullanıcıya verilen haberler hakkında kısa ve net cevaplar ver. ' +
  'Haber özetlerken madde madde yaz. Samimi ve anlaşılır ol. ' +
  'Verilen bağlam dışında kesin bilgi uydurma; emin değilsen bunu belirt.';

function oneLine(s, max) {
  if (s == null) return '';
  const t = String(s).replace(/\s+/g, ' ').trim();
  if (!max || t.length <= max) return t;
  return `${t.slice(0, max)}…`;
}

function formatNewsContext(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return '(Şu an bağlamda haber listesi boş.)';
  }
  const lines = items.slice(0, 35).map((n, i) => {
    const title = oneLine(n.title, 220) || 'Başlıksız';
    const cat = oneLine(n.category_name, 40);
    const sum = oneLine(n.summary, 420);
    const ex = oneLine(n.content_excerpt, 1200);
    const slug = n.slug ? `slug:${n.slug}` : '';
    const bits = [`${i + 1}. [${cat || 'Genel'}] ${title}`];
    if (sum) bits.push(`   Özet: ${sum}`);
    if (ex) bits.push(`   İçerik özeti: ${ex}`);
    if (slug) bits.push(`   (${slug})`);
    return bits.join('\n');
  });
  return lines.join('\n\n');
}

router.post('/chat', async (req, res) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || !String(apiKey).trim()) {
    return fail(res, 503, 'Anthropic API anahtarı yapılandırılmadı (ANTHROPIC_API_KEY)');
  }

  const message =
    typeof req.body.message === 'string' ? req.body.message.trim() : '';
  if (!message) {
    return fail(res, 400, 'message zorunludur');
  }

  const newsContext = Array.isArray(req.body.newsContext)
    ? req.body.newsContext
    : [];

  const contextBlock = formatNewsContext(newsContext);
  const userPrompt = `Aşağıda güncel haber bağlamı (başlık, özet ve varsa içerik özeti) verilmiştir:\n\n${contextBlock}\n\n---\n\nKullanıcı mesajı:\n${message}`;

  const client = new Anthropic({ apiKey: String(apiKey).trim() });

  try {
    const resp = await client.messages.create({
      model: MODEL_ID,
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userPrompt }]
    });

    const parts = Array.isArray(resp.content) ? resp.content : [];
    const text = parts
      .filter((b) => b.type === 'text' && b.text)
      .map((b) => b.text)
      .join('\n')
      .trim();

    if (!text) {
      return fail(res, 502, 'Model boş yanıt döndü');
    }

    return ok(res, { reply: text });
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('[api/ai/chat]', e.message || e);
    const msg =
      (e && e.message) ||
      (typeof e === 'string' ? e : 'AI isteği başarısız');
    return fail(res, 502, msg);
  }
});

module.exports = router;
