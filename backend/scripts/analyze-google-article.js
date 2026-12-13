const axios = require('axios');
const desktopUA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36';
const mobileUA =
  'Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const argv = process.argv.slice(2);
const useMobile = argv.includes('--mobile');
const linkArg = argv.find((a) => a.startsWith('http'));
const UA = useMobile ? mobileUA : desktopUA;
const link =
  linkArg ||
  'https://news.google.com/rss/articles/CBMiWEFVX3lxTE56TXJqVkVmZXJaX2xURXNld1JBZGVUcEg4RjZqdXZpalp1TTV3OVhOckcxcHlZTHNGeFVKSVZheVZhcHNNUW9mMHRwWDZGZ2thVjVHb2tCeHY?oc=5';

(async () => {
  console.log('UA:', useMobile ? 'mobile' : 'desktop');
  const res = await axios.get(link, {
    timeout: 20000,
    maxRedirects: 10,
    headers: { 'User-Agent': UA },
    validateStatus: () => true
  });
  const raw = String(res.data || '');
  console.log('status', res.status, 'len', raw.length);
  const patterns = [
    'clickthrough',
    'canonical',
    'publisher',
    'articleUrl',
    'article_url',
    'sourceUrl',
    'webpage',
    'WEBPAGE',
    'og:url',
    'alternate',
    'reference',
    'href',
    'http://',
    'https://'
  ];
  for (const p of patterns) {
    const i = raw.indexOf(p);
    if (i >= 0) {
      console.log(
        '\n---',
        p,
        '---',
        raw.slice(i, Math.min(i + 180, raw.length)).replace(/\s+/g, ' ')
      );
    }
  }
  const domains = [
    'hurriyet',
    'milliyet',
    'sabah',
    'ensonhaber',
    'aa.com.tr',
    'trthaber',
    'ntv.com',
    'cnn.com.tr'
  ];
  const low = raw.toLowerCase();
  for (const d of domains) {
    const idx = low.indexOf(d);
    if (idx >= 0) {
      console.log(
        '\n*** domain',
        d,
        raw.slice(Math.max(0, idx - 80), idx + 160).replace(/\s+/g, ' ')
      );
    }
  }
  // All https URLs that look external (rough)
  const urlRe = /https?:\/\/[a-zA-Z0-9][-a-zA-Z0-9.]*[a-zA-Z0-9](?::[0-9]+)?\/[^"'\\\s<]{8,}/g;
  const found = raw.match(urlRe) || [];
  const ext = new Set();
  for (const u of found) {
    const l = u.toLowerCase();
    if (
      l.includes('google.') ||
      l.includes('gstatic') ||
      l.includes('googleusercontent')
    )
      continue;
    if (/\.(woff2?|ttf|eot|svg)(\?|$)/.test(l)) continue;
    ext.add(u.split('&')[0]);
  }
  console.log('\n--- external-like URLs (sample) ---');
  [...ext].slice(0, 25).forEach((u) => console.log(u));
})().catch((e) => console.error(e));
