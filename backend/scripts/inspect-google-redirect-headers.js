const axios = require('axios');
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36';
const link =
  'https://news.google.com/rss/articles/CBMiWEFVX3lxTE56TXJqVkVmZXJaX2xURXNld1JBZGVUcEg4RjZqdXZpalp1TTV3OVhOckcxcHlZTHNGeFVKSVZheVZhcHNNUW9mMHRwWDZGZ2thVjVHb2tCeHY?oc=5';

(async () => {
  const r = await axios.get(link, {
    maxRedirects: 0,
    timeout: 15000,
    headers: { 'User-Agent': UA },
    validateStatus: () => true
  });
  console.log('status', r.status, 'location', r.headers.location);
})().catch((e) => console.error(e.message));
