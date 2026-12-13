import { API_ORIGIN, apiFetch } from './client';
import { normalizeArticle } from '../utils/format';

export async function fetchCategories() {
  const data = await apiFetch('/categories');
  return Array.isArray(data) ? data : [];
}

export async function fetchNewsList(params = {}) {
  const q = new URLSearchParams(params).toString();
  const data = await apiFetch(`/news${q ? `?${q}` : ''}`);
  const items = (data?.items || []).map(normalizeArticle).filter(Boolean);
  return { ...data, items };
}

export async function fetchNewsByCategory(slug, limit = 15) {
  const data = await fetchNewsList({ category: slug, limit });
  return data.items;
}

export async function fetchNewsById(id) {
  const urls = [
    `${API_ORIGIN}/api/haberler/${id}`,
    `${API_ORIGIN}/api/haber/${id}`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      const body = await res.json();
      if (!res.ok) continue;
      const raw = body.data ?? body;
      if (raw.baslik != null) {
        return normalizeArticle({
          id: raw.id,
          title: raw.baslik,
          summary: raw.ozet,
          content: raw.icerik,
          cover_image: raw.gorsel_url,
          category_name: raw.kategori,
          source_name: raw.kaynak,
          published_at: raw.tarih,
        });
      }
      return normalizeArticle(raw);
    } catch {
      /* sonraki */
    }
  }
  throw new Error('Haber bulunamadı');
}

export async function fetchAdminNews(token, params = {}) {
  const q = new URLSearchParams({ ...params, limit: params.limit || 50 }).toString();
  const data = await apiFetch(`/news/admin/all?${q}`, { token });
  return (data?.items || []).map(normalizeArticle).filter(Boolean);
}

export async function fetchAdminStats(token) {
  return apiFetch('/admin/stats', { token });
}
