/** ADIM 3: Veritabanında news tablosu özeti — node backend/scripts/check-news-db.js */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const db = require('../src/config/database');

async function main() {
  await db.init();
  const kontrol = await db.get(
    "SELECT COUNT(*) AS sayi FROM news WHERE status = 'published'"
  );
  // eslint-disable-next-line no-console
  console.log('DB haber sayısı (published):', kontrol.sayi);
  const son3 = await db.all(
    `
    SELECT id, title AS baslik, datetime(COALESCE(published_at, created_at)) AS tarih
    FROM news WHERE status = 'published'
    ORDER BY datetime(COALESCE(published_at, created_at)) DESC
    LIMIT 3
  `
  );
  // eslint-disable-next-line no-console
  console.log('Son 3 haber:', son3);
  await db.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
