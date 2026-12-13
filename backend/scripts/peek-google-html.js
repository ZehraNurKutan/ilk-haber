const axios = require('axios');
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
(async () => {
  const link =
    'https://news.google.com/rss/articles/CBMiWEFVX3lxTE56TXJqVkVmZXJaX2xURXNld1JBZGVUcEg4RjZqdXZpalp1TTV3OVhOckcxcHlZTHNGeFVKSVZheVZhcHNNUW9mMHRwWDZGZ2thVjVHb2tCeHY?oc=5';
  const res = await axios.get(link, {
    timeout: 15000,
    maxRedirects: 10,
    headers: { 'User-Agent': UA, Accept: 'text/html' },
    validateStatus: () => true
  });
  const raw = String(res.data || '');
  console.log('status', res.status, 'len', raw.length);
  const m1 = raw.match(/https?:\\?\/\\?\/[a-z0-9.-]+\.[a-z]{2,}\/[^"'\\s]{10,}/gi);
  const uniq = [...new Set((m1 || []).slice(0, 40))];
  const nonG = uniq.filter(
    (u) => !u.includes('google.') && !u.includes('gstatic.com')
  );
  console.log('sample urls non-google', nonG.slice(0, 8));
})().catch((e) => console.error(e.message));
