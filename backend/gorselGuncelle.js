/**
 * Mevcut kayıtlarda Google / picsum yer tutucu kapakları yayıncı og:image ile değiştirir.
 * news tablosu: cover_image, original_url
 */
const path = require('path');
const crypto = require('crypto');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const db = require('./src/config/database');
const gorselCek = require('./gorselCek');
const { resolvePublisherArticleUrl } = require('./publisherResolve');
const { resolveGoogleNewsArticleUrl } = require('./googleNewsResolveUrl');

async function runGorselGuncelle() {
  await db.init();

  const rows = await db.all(
    `
    SELECT id, original_url, cover_image
    FROM news
    WHERE status = 'published'
      AND original_url IS NOT NULL
      AND trim(original_url) != ''
      AND (
        cover_image IS NULL
        OR lower(cover_image) LIKE '%google%'
        OR lower(cover_image) LIKE '%googleusercontent%'
        OR lower(cover_image) LIKE '%gstatic%'
        OR lower(cover_image) LIKE '%picsum.photos%'
        OR lower(cover_image) LIKE '%picsum%'
      )
    ORDER BY id ASC
  `
  );

  // eslint-disable-next-line no-console
  console.log(`${rows.length} haberin görseli güncellenecek...`);

  let ok = 0;
  for (const row of rows) {
    try {
      let pub = await resolveGoogleNewsArticleUrl(row.original_url);
      if (/news\.google\.com/i.test(String(pub))) {
        pub = await resolvePublisherArticleUrl(row.original_url);
      }
      let img = await gorselCek(pub, { timeout: 12000 });
      if (!img && pub !== row.original_url) {
        img = await gorselCek(row.original_url, { timeout: 10000 });
      }
      if (img) {
        await db.run(
          `UPDATE news SET cover_image = ?, updated_at = datetime('now') WHERE id = ?`,
          img,
          row.id
        );
        ok += 1;
        // eslint-disable-next-line no-console
        console.log('Güncellendi:', row.id);
      } else if (
        row.cover_image &&
        gorselCek.isGoogleNewsPlaceholderImage(row.cover_image)
      ) {
        const seed = crypto
          .createHash('md5')
          .update(String(row.original_url || row.id))
          .digest('hex')
          .slice(0, 14);
        const fallback = `https://picsum.photos/seed/gu${row.id}${seed}/800/450`;
        await db.run(
          `UPDATE news SET cover_image = ?, updated_at = datetime('now') WHERE id = ?`,
          fallback,
          row.id
        );
        ok += 1;
        // eslint-disable-next-line no-console
        console.log('Google görseli kaldırıldı (picsum):', row.id);
      }
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('Atlandı:', row.id, e.message);
    }
    // eslint-disable-next-line no-await-in-loop
    await new Promise((r) => setTimeout(r, 500));
  }

  // eslint-disable-next-line no-console
  console.log(`Bitti. Güncellenen: ${ok} / ${rows.length}`);
  await db.close();
}

if (require.main === module) {
  runGorselGuncelle().catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  });
}

module.exports = { runGorselGuncelle };
