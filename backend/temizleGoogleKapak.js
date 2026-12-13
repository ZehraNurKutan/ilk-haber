/**
 * Kapak görseli Google kaynaklı (veya eski placeholder) satırları siler.
 * Tablo: news (cover_image). Proje kökü: npm run temizle:google-kapak
 */
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const db = require('./src/config/database');

(async () => {
  await db.init();
  const r = await db.run(
    `DELETE FROM news WHERE cover_image IS NOT NULL AND (
      lower(cover_image) LIKE '%google%'
      OR lower(cover_image) LIKE '%googleusercontent%'
      OR lower(cover_image) LIKE '%gstatic%'
    )`
  );
  // eslint-disable-next-line no-console
  console.log(
    '[temizleGoogleKapak] Silinen satır:',
    r.changes != null ? r.changes : '—'
  );
  await db.close();
})().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
