/**
 * news tablosunu boşaltır, doğrudan Türk site RSS’lerinden yeniden doldurur.
 * Kullanım: npm run rss:reset (proje kökünden)
 */
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const db = require('./src/config/database');

(async () => {
  await db.init();
  await db.run('DELETE FROM news');
  // eslint-disable-next-line no-console
  console.log('[rssYenile] Eski haberler silindi (news)');
  const { syncAllFeeds } = require('./haberCek');
  await syncAllFeeds();
  await db.close();
  // eslint-disable-next-line no-console
  console.log('[rssYenile] Tamam');
})().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
