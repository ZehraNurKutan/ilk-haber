const axios = require('axios');
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36';
const link =
  process.argv[2] ||
  'https://news.google.com/rss/articles/CBMiWEFVX3lxTE56TXJqVkVmZXJaX2xURXNld1JBZGVUcEg4RjZqdXZpalp1TTV3OVhOckcxcHlZTHNGeFVKSVZheVZhcHNNUW9mMHRwWDZGZ2thVjVHb2tCeHY?oc=5';

(async () => {
  const alt = link.replace('/rss/articles/', '/articles/');
  for (const u of [link, alt]) {
    const res = await axios.get(u, {
      timeout: 20000,
      maxRedirects: 15,
      headers: { 'User-Agent': UA },
      validateStatus: () => true
    });
    const finalUrl = res.request?.res?.responseUrl || u;
    console.log('requested', u);
    console.log('finalUrl', finalUrl);
    console.log('status', res.status);
  }
})().catch(console.error);
