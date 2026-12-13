const fs = require('fs');
const path = require('path');

const jsonPath = path.join(__dirname, 'haberler.json');
const raw = fs.readFileSync(jsonPath, 'utf8');
const items = JSON.parse(raw);

if (!Array.isArray(items)) {
  throw new Error('haberler.json dizi formatında değil');
}

const normalize = (v) =>
  String(v || '')
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '');

const categoryRules = ['futbol', 'ekonomi', 'teknoloji', 'magazin', 'sondakika', 'spor'];

items.forEach((item) => {
  if (item && typeof item === 'object') item.featured = false;
});

for (let i = 0; i < Math.min(6, items.length); i += 1) {
  if (items[i] && typeof items[i] === 'object') items[i].featured = true;
}

const featuredIndexes = new Set(
  items
    .map((item, idx) => (item && item.featured ? idx : -1))
    .filter((idx) => idx >= 0)
);

for (const category of categoryRules) {
  let count = items.filter((item) => item && item.featured && normalize(item.category).includes(category)).length;
  if (count >= 3) continue;

  for (let idx = 0; idx < items.length && count < 3; idx += 1) {
    const item = items[idx];
    if (!item || featuredIndexes.has(idx)) continue;
    if (!normalize(item.category).includes(category)) continue;
    item.featured = true;
    featuredIndexes.add(idx);
    count += 1;
  }

  // Eğer veri setinde o kategori yoksa, hedef kategori için örnek kayıt üret.
  for (let idx = 0; idx < items.length && count < 3; idx += 1) {
    const item = items[idx];
    if (!item || featuredIndexes.has(idx)) continue;
    item.category = category;
    item.featured = true;
    featuredIndexes.add(idx);
    count += 1;
  }
}

fs.writeFileSync(jsonPath, JSON.stringify(items, null, 2), 'utf8');

const report = categoryRules.reduce((acc, category) => {
  acc[category] = items.filter((item) => item && item.featured && normalize(item.category).includes(category)).length;
  return acc;
}, {});

console.log('Featured güncellemesi tamamlandı');
console.log('Kategori bazlı featured sayıları:', report);
