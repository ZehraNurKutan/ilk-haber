import { mediaUrl, PLACEHOLDER_IMAGE } from '../api/newsApi';

export function pickImageRaw(row) {
  if (!row || typeof row !== 'object') return '';
  for (const key of ['cover_image', 'image_url', 'image', 'gorsel', 'gorsel_url']) {
    const raw = row[key];
    if (raw != null && String(raw).trim()) return String(raw).trim();
  }
  return '';
}

export function normalizeArticle(row) {
  if (!row) return null;
  const imageRaw = pickImageRaw(row);
  const catSlug = row.category_slug || '';
  return {
    id: row.id,
    slug: row.slug,
    title: row.title || '',
    summary: row.summary || '',
    content: row.content,
    category: row.category_name || (catSlug ? catSlug.replace(/-/g, ' ') : ''),
    categorySlug: catSlug,
    date: row.published_at || row.created_at,
    imageRaw,
    image: mediaUrl(imageRaw),
    sourceName: row.source_name || '',
    isFeatured: !!row.is_featured,
  };
}

export function formatNewsDate(raw) {
  if (!raw) return '—';
  const d = new Date(raw);
  return Number.isNaN(d.getTime())
    ? String(raw)
    : d.toLocaleString('tr-TR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
}

export function slugifyCatName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[\s\W-]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function hasRealImage(n) {
  return n?.imageRaw && /^https?:\/\//i.test(n.imageRaw);
}

export const FINANCE_DATA = {
  bist: { val: '11.248', perc: '%0,42', up: true },
  dolar: { val: '45,24', perc: '%0,12', up: true },
  altin: { val: '6.897', perc: '%1,20', up: true },
  euro: { val: '53,38', perc: '%0,05', up: false },
  gumus: { val: '118,2', perc: '%0,30', up: true },
  bitcoin: { val: '81.039', perc: '%2,10', up: true },
};

export { PLACEHOLDER_IMAGE };
