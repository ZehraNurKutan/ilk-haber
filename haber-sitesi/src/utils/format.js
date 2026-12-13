import { API_ORIGIN, PLACEHOLDER } from '../api/client';

export function pickImage(row) {
  if (!row) return '';
  for (const k of ['cover_image', 'image_url', 'image', 'gorsel_url', 'gorsel']) {
    const v = row[k];
    if (v != null && String(v).trim()) return String(v).trim();
  }
  return '';
}

export function mediaUrl(path) {
  if (!path?.trim()) return PLACEHOLDER;
  const s = String(path).trim();
  if (/^https?:\/\//i.test(s)) return s;
  return `${API_ORIGIN}${s.startsWith('/') ? '' : '/'}${s}`;
}

export function normalizeArticle(row) {
  if (!row) return null;
  const imageRaw = pickImage(row);
  const slug = row.category_slug || '';
  return {
    id: row.id,
    slug: row.slug,
    title: row.title || row.baslik || '',
    summary: row.summary || row.ozet || '',
    content: row.content || row.icerik || '',
    category: row.category_name || row.kategori || slug.replace(/-/g, ' '),
    categorySlug: slug,
    date: row.published_at || row.created_at || row.tarih,
    imageRaw,
    image: mediaUrl(imageRaw),
    sourceName: row.source_name || row.kaynak || '',
    isFeatured: !!row.is_featured,
  };
}

export function formatDate(raw) {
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

export function slugify(text) {
  return String(text || '')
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

export function hasImage(n) {
  return n?.imageRaw && /^https?:\/\//i.test(n.imageRaw);
}
