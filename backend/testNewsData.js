/**
 * NewsData.io key + yanıt gövdesi kontrolü.
 * Kullanım: node backend/testNewsData.js  (proje kökünden veya backend içinden)
 */
const path = require('path');
const axios = require('axios');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const key = process.env.NEWSDATA_API_KEY && String(process.env.NEWSDATA_API_KEY).trim();
if (!key) {
  // eslint-disable-next-line no-console
  console.log('NEWSDATA_API_KEY .env içinde yok. https://newsdata.io/register');
  process.exit(1);
}

const url = 'https://newsdata.io/api/1/news';

axios
  .get(url, {
    params: {
      apikey: key,
      language: 'tr',
      category: 'top'
    },
    timeout: 15000,
    validateStatus: () => true
  })
  .then((res) => {
    if (res.status !== 200) {
      // eslint-disable-next-line no-console
      console.log('HTTP', res.status, res.data);
      return;
    }
    const haberler = res.data.results || [];
    // eslint-disable-next-line no-console
    console.log('Toplam haber:', haberler.length);
    // eslint-disable-next-line no-console
    console.log('İlk haber başlık:', haberler[0]?.title);
    // eslint-disable-next-line no-console
    console.log('İlk haber görsel:', haberler[0]?.image_url);
    // eslint-disable-next-line no-console
    console.log(
      'Görselü olanlar:',
      haberler.filter((h) => h.image_url).length
    );
  })
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.log('HATA:', err.response?.data || err.message);
  });
