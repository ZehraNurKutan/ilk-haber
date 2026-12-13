const fs = require('fs');
const path = require('path');

const csvPath = path.join(__dirname, 'haberler.csv');
const jsonPath = path.join(__dirname, 'haberler.json');

const csvData = fs.readFileSync(csvPath, 'utf8');
const lines = csvData.trim().split('\n');
const headers = lines[0].split(',').map((h) => h.trim().replace(/"/g, ''));

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const pick = (row, keys) => {
  const found = keys.find((k) => row[k] && String(row[k]).trim());
  return found ? String(row[found]).trim() : '';
};

const rows = lines.slice(1).map((line) => {
  const values = line.match(/(".*?"|[^,]+)(?=\s*,|\s*$)/g) || [];
  const obj = {};
  headers.forEach((h, i) => {
    obj[h] = values[i] ? values[i].replace(/"/g, '').trim() : '';
  });
  return obj;
});

console.log('Toplam satır:', rows.length);
console.log('Kolonlar:', headers);
console.log('İlk kayıt:', rows[0]);

const haberler = rows.map((row, index) => {
  const title = pick(row, ['title', 'haber', 'baslik', 'news_title']) || `Haber ${index + 1}`;
  const category = pick(row, ['category', 'kategori', 'type']) || 'gundem';
  const summary = pick(row, ['summary', 'ozet', 'aciklama']) || title;
  const content = pick(row, ['content', 'icerik', 'metin']) || `${title} ile ilgili detaylar.`;
  const date = pick(row, ['date', 'tarih', 'created_at']) || '2026-04-29';
  const slug = slugify(title) || `haber-${index + 1}`;
  const imageSeed = slug || `haber-${index + 1}`;
  const featuredRaw = pick(row, ['featured', 'one_cikan', 'is_featured']).toLowerCase();
  const featured = featuredRaw === 'true' || featuredRaw === '1' || featuredRaw === 'evet';
  const statusRaw = pick(row, ['status', 'durum']).toLowerCase();
  const status = statusRaw === 'draft' ? 'draft' : 'published';

  return {
    id: index + 1,
    title,
    slug,
    category,
    summary,
    content,
    image: `https://picsum.photos/seed/${encodeURIComponent(imageSeed)}/800/500`,
    author: 'Haber Merkezi',
    date,
    hits: 0,
    featured,
    status,
    tags: []
  };
});

fs.writeFileSync(jsonPath, JSON.stringify(haberler, null, 2), 'utf8');
console.log('haberler.json yazıldı:', jsonPath);
