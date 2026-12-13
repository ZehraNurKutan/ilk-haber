import { API_ORIGIN } from './client';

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

export async function fetchTobiReply(soru) {
  const res = await fetch(`${API_ORIGIN}/api/tobi`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ soru }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.hata || 'Tobi yanıt veremedi');
  return data.cevap || '';
}
