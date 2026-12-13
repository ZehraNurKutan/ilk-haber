/**
 * Google News RSS linklerini (…/rss/articles/CBMi…) gerçek yayıncı URL’sine çözer.
 * - Eski: base64 gövdeden protobuf sonrası düz metin URL
 * - Yeni (~2024+): batchexecute RPC (Fbv4je / garturlreq)
 * Kaynak: MIT gist (huksley / Ruslan Gainutdinov) uyarlaması.
 */
const axios = require('axios');

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/**
 * @param {string} base64Id articles/ son segment (query hariç)
 * @returns {Promise<string>}
 */
async function fetchDecodedBatchExecute(base64Id) {
  /* Gist (MIT) ile aynı gövde; US:en / en-US yaygın uyumluluk */
  const s =
    '[[["Fbv4je","[\\"garturlreq\\",[[\\"en-US\\",\\"US\\",[\\"FINANCE_TOP_INDICES\\",\\"WEB_TEST_1_0_0\\"],null,null,1,1,\\"US:en\\",null,180,null,null,null,null,null,0,null,null,[1608992183,723341000]],\\"en-US\\",\\"US\\",1,[2,3,4,8],1,0,\\"655000234\\",0,0,null,0],\\"' +
    base64Id +
    '\\"]",null,"generic"]]]';

  const res = await axios.post(
    'https://news.google.com/_/DotsSplashUi/data/batchexecute?rpcids=Fbv4je',
    'f.req=' + encodeURIComponent(s),
    {
      timeout: 18000,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8',
        Referer: 'https://news.google.com/',
        'User-Agent': UA,
        Accept: '*/*'
      },
      validateStatus: (c) => c >= 200 && c < 500
    }
  );
  const text = String(res.data || '');
  const header = '[\\"garturlres\\",\\"';
  const i = text.indexOf(header);
  if (i >= 0) {
    const start = text.indexOf(header) + header.length;
    const rest = text.slice(start);
    const foot = rest.indexOf('\\",');
    if (foot >= 0) {
      const raw = rest.slice(0, foot);
      const url = raw.replace(/\\\//g, '/');
      if (/^https?:\/\//i.test(url)) return url;
    }
  }
  const alt = text.match(/https?:\\\/\\\/[^"'\\\s]{12,}/);
  if (alt && !/news\.google\.com/i.test(alt[0]))
    return alt[0].replace(/\\\//g, '/');

  throw new Error('garturlres bulunamadı');
}

/**
 * @param {string} sourceUrl
 * @returns {Promise<string>} yayıncı https URL veya çözülemezse sourceUrl
 */
async function resolveGoogleNewsArticleUrl(sourceUrl) {
  if (!sourceUrl || typeof sourceUrl !== 'string') return sourceUrl;
  let url;
  try {
    url = new URL(sourceUrl);
  } catch (_) {
    return sourceUrl;
  }
  if (!/news\.google\.com/i.test(url.hostname)) return sourceUrl;

  const parts = url.pathname.split('/').filter(Boolean);
  const idx = parts.indexOf('articles');
  if (idx < 0 || !parts[idx + 1]) return sourceUrl;
  const base64 = parts[idx + 1].split('?')[0];
  if (!base64) return sourceUrl;

  let bin;
  try {
    bin = Buffer.from(base64, 'base64').toString('binary');
  } catch (_) {
    return sourceUrl;
  }

  const prefix = Buffer.from([0x08, 0x13, 0x22]).toString('binary');
  let str = bin.startsWith(prefix) ? bin.slice(prefix.length) : bin;

  const suffix = Buffer.from([0xd2, 0x01, 0x00]).toString('binary');
  if (str.endsWith(suffix)) str = str.slice(0, -suffix.length);

  const bytes = Uint8Array.from(str, (c) => c.charCodeAt(0));
  const first = bytes[0];
  let payload;
  if (first !== undefined && first >= 0x80) {
    payload = str.slice(2, first + 2);
  } else if (first !== undefined) {
    payload = str.slice(1, first + 1);
  } else {
    payload = str;
  }

  if (payload.startsWith('AU_yqL')) {
    try {
      return await fetchDecodedBatchExecute(base64);
    } catch (_) {
      return sourceUrl;
    }
  }

  if (/^https?:\/\//i.test(payload)) return payload;
  return sourceUrl;
}

module.exports = { resolveGoogleNewsArticleUrl, fetchDecodedBatchExecute };
