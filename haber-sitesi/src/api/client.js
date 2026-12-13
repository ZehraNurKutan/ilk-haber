export const API_ORIGIN =
  process.env.REACT_APP_API_ORIGIN?.replace(/\/$/, '') || 'http://localhost:3000';

export const API_BASE = `${API_ORIGIN}/api`;
export const PLACEHOLDER = '/placeholder.jpg';
const TOKEN_KEY = 'ilkhaber_token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(t) {
  try {
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* yoksay */
  }
}

async function parseJson(res) {
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return res.json();
  return { message: await res.text() };
}

export async function apiFetch(path, { method = 'GET', body, token, raw } = {}) {
  const url = path.startsWith('http') ? path : `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = {};
  const t = token !== undefined ? token : getToken();
  if (t?.trim()) headers.Authorization = `Bearer ${t.trim()}`;
  let payload = body;
  if (payload != null && !(payload instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(payload);
  }
  const res = await fetch(url, { method, headers, body: payload });
  const json = await parseJson(res);
  if (raw) return { res, json };
  if (!res.ok) {
    throw new Error(json?.message || json?.hata || json?.error || `HTTP ${res.status}`);
  }
  if (json && typeof json === 'object' && 'success' in json) {
    if (json.success === false) throw new Error(json.message || 'İstek başarısız');
    return Object.prototype.hasOwnProperty.call(json, 'data') ? json.data : json;
  }
  return json;
}
