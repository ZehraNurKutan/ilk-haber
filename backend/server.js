const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

/* Canlı haber (NewsAPI) debug: tanımsızsa canlı çekme çalışmaz */
// eslint-disable-next-line no-console
console.log(
  '[env] NEWS_API_KEY:',
  process.env.NEWS_API_KEY === undefined || process.env.NEWS_API_KEY === ''
    ? 'undefined veya boş'
    : `tanımlı (${String(process.env.NEWS_API_KEY).length} karakter)`
);
// eslint-disable-next-line no-console
console.log(
  '[env] NEWSDATA_API_KEY:',
  !process.env.NEWSDATA_API_KEY || String(process.env.NEWSDATA_API_KEY).trim() === ''
    ? 'undefined veya boş (haber çekimi yapılmaz)'
    : `tanımlı (${String(process.env.NEWSDATA_API_KEY).trim().length} karakter)`
);

if (!process.env.JWT_SECRET) {
  console.error('[FATAL] JWT_SECRET ortam değişkeni tanımlanmalı. .env.example dosyasına bakın.');
  process.exit(1);
}

const PORT = Number(process.env.PORT) || 3000;

require('./src/config/database')
  .init()
  .then(async () => {
    const db = require('./src/config/database');
    /* Proje tablosu `news` (haberler yok). Tam temizlik: CLEAR_NEWS_ON_BOOT=1 ile açılışta bir kez. */
    if (process.env.CLEAR_NEWS_ON_BOOT === '1') {
      await db.run('DELETE FROM news');
      // eslint-disable-next-line no-console
      console.log('✅ Veritabanı temizlendi (news)');
      // eslint-disable-next-line no-console
      console.warn(
        '[CLEAR_NEWS_ON_BOOT=1] Her sunucu açılışında tüm haberler silinir; ana sayfa boş kalır / haberCek dolana kadar bekleyin. Geliştirmede .env içinde 0 yapın.'
      );
    }
    const app = require('./src/app');
    /* Site içi haber: GET /api/haber/:id, GET /haber/:id (haberPublic.js → saha.db) */
    /* AI özet: POST /api/ozet — Groq (routes/ozet.js, GROQ_API_KEY) */
    app.listen(PORT, () => {
      // eslint-disable-next-line no-console
      console.log(
        `API ${PORT} portunda (${process.env.NODE_ENV || 'development'})`
      );
      try {
        require('./haberCek').start();
      } catch (e) {
        console.error('[haberCek] Başlatılamadı:', e);
      }
    });
  })
  .catch((err) => {
    console.error('[FATAL] Veritabanı başlatılamadı:', err);
    process.exit(1);
  });
