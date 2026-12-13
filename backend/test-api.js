/**
 * NewsAPI doğrudan test — çalıştır: node backend/test-api.js
 * .env backend/ klasöründe olmalı (NEWS_API_KEY).
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const axios = require('axios');

// eslint-disable-next-line no-console
console.log(
  '[test-api] process.env.NEWS_API_KEY:',
  process.env.NEWS_API_KEY === undefined || process.env.NEWS_API_KEY === ''
    ? 'undefined veya boş'
    : `tanımlı (${String(process.env.NEWS_API_KEY).length} karakter)`
);

async function test() {
  try {
    const res = await axios.get('https://newsapi.org/v2/top-headlines', {
      params: {
        country: 'tr',
        apiKey: process.env.NEWS_API_KEY,
        pageSize: 5
      }
    });
    // eslint-disable-next-line no-console
    console.log('✅ API çalışıyor:', res.data.totalResults, 'haber');
    if (res.data.articles && res.data.articles.length > 0) {
      // eslint-disable-next-line no-console
      console.log(res.data.articles[0]);
    } else {
      // eslint-disable-next-line no-console
      console.log(
        '(articles boş — ülke/kaynak filtresi veya gün içi yayın nedeniyle 0 olabilir; status:',
        res.data.status + ')'
      );
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.log('❌ Hata:', err.response?.data || err.message);
  }
}

test();
