const { generateWithGemini } = require('./geminiService');

const MAX_CHARS = 10000;
const TRUNCATE_CHARS = 8000;

function truncateContentForAI(content) {
  const str = String(content || '');
  if (str.length > MAX_CHARS) return str.slice(0, TRUNCATE_CHARS);
  return str;
}

function parseTagsFromModel(tagsJsonStr) {
  const cleanJson = String(tagsJsonStr || '')
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();
  try {
    const parsed = JSON.parse(cleanJson);
    if (!Array.isArray(parsed)) throw new Error('Etiket yanıtı dizi değil');
    return parsed.map((t) => String(t || '').trim()).filter(Boolean);
  } catch {
    return cleanJson
      .split(',')
      .map((t) => t.replace(/["'[\]]/g, '').trim())
      .filter(Boolean);
  }
}

async function summarizeNews(row) {
  if (row.summary && String(row.summary).trim().length > 0) {
    return { summary: String(row.summary).trim(), cached: true };
  }
  const raw = row.content || '';
  if (!raw || !String(raw).trim()) throw new Error('Haber içeriği boş.');

  const content = truncateContentForAI(raw);
  const prompt = `Aşağıdaki haber metnini Türkçe olarak 3-4 cümleyle özetle. 
Sadece özeti yaz, başka bir şey ekleme.

Haber: ${content}`;

  const summary = await generateWithGemini(prompt, 500);
  return { summary, cached: false };
}

async function generateTagsForNews(row) {
  const raw = row.content || '';
  if (!raw || !String(raw).trim()) throw new Error('Haber içeriği boş.');

  const content = truncateContentForAI(raw);
  const prompt = `Aşağıdaki haberin konusuna göre 3-6 adet kısa Türkçe etiket üret.
SADECE JSON array formatında döndür, örnek: ["ekonomi", "borsa", "faiz"]
Başka hiçbir şey yazma.

Haber: ${content}`;

  const tagsJsonStr = await generateWithGemini(prompt, 250);
  return parseTagsFromModel(tagsJsonStr);
}

module.exports = {
  summarizeNews,
  generateTagsForNews,
  parseTagsFromModel
};
