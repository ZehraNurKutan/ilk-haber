import { API_ORIGIN, API_BASE, getToken } from './client';

export { API_ORIGIN, API_BASE };
export const PLACEHOLDER_IMAGE = '/placeholder.jpg';

function unwrapNewsItems(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload?.items) return payload.items;
  if (payload?.data?.items) return payload.data.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

async function parseBody(res) {
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return res.json();
  return { success: false, message: await res.text() };
}

export async function apiFetch(path, options = {}) {
  const url = `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = { ...(options.headers || {}) };
  const token = options.token ?? getToken();
  if (token?.trim()) headers.Authorization = `Bearer ${token.trim()}`;

  let body = options.body;
  if (body != null && !(body instanceof FormData)) {
    body = JSON.stringify(body);
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  const res = await fetch(url, { method: options.method || 'GET', headers, body });
  const json = await parseBody(res);
  if (!res.ok) {
    throw new Error(json?.message || json?.error || `HTTP ${res.status}`);
  }
  if (json && typeof json === 'object' && 'success' in json) {
    if (json.success === false) throw new Error(json.message || 'API başarısız');
    return Object.prototype.hasOwnProperty.call(json, 'data') ? json.data : json;
  }
  return json;
}

export function mediaUrl(path) {
  if (path == null || path === '') return PLACEHOLDER_IMAGE;
  const s = String(path).trim();
  if (/^https?:\/\//i.test(s)) return s;
  return `${API_ORIGIN}${s.startsWith('/') ? '' : '/'}${s}`;
}

export function categories() {
  return apiFetch('/categories');
}

export async function newsList(params = {}) {
  const q = new URLSearchParams(params).toString();
  const data = await apiFetch(`/news${q ? `?${q}` : ''}`);
  if (data?.items) return data;
  return { items: unwrapNewsItems(data), page: 1, limit: 0, total: 0 };
}

export async function newsForCategory(slug, limit = 15) {
  const data = await newsList({ category: slug, limit });
  return data.items || [];
}

export async function fetchHaberById(id) {
  const urls = [
    `${API_BASE}/haberler/${encodeURIComponent(id)}`,
    `${API_ORIGIN}/api/haber/${encodeURIComponent(id)}`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      const body = await res.json();
      if (!res.ok) continue;
      return normalizeLegacyHaber(body.data ? body : body);
    } catch {
      /* sonraki */
    }
  }
  throw new Error('Haber bulunamadı');
}

function normalizeLegacyHaber(body) {
  const h = body.data && typeof body.data === 'object' ? body.data : body;
  if (h.baslik != null || h.icerik != null) {
    return {
      id: h.id,
      title: h.baslik || h.title || '',
      summary: h.ozet || h.summary || '',
      content: h.icerik || h.content || '',
      image_url: h.gorsel_url || h.image_url || h.image || '',
      category: h.kategori || h.category_name || '',
      source: h.kaynak || h.source_name || '',
      date: h.tarih || h.published_at || h.created_at,
      link: h.url || h.link || h.original_url || null,
    };
  }
  return {
    id: h.id,
    title: h.title || '',
    summary: h.summary || '',
    content: h.content || '',
    image_url: h.cover_image || h.image_url || h.image || '',
    category: h.category_name || '',
    source: h.source_name || '',
    date: h.published_at || h.created_at,
    link: h.original_url || null,
  };
}

export async function fetchAiOzet(content) {
  const res = await fetch(`${API_ORIGIN}/api/ozet`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.hata || 'Özet alınamadı');
  return data.ozet || '';
}

export async function tobiChat(soru) {
  const res = await fetch(`${API_ORIGIN}/api/tobi`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ soru }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.hata || 'Tobi yanıt veremedi');
  return data.cevap || '';
}

export { normalizeLegacyHaber as normalizeHaberDetail };
