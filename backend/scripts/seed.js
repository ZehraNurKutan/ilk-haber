require('dotenv').config({ path: `${__dirname}/../.env` });

const path = require('path');
const db = require('../db');

// Root'taki statik data
// eslint-disable-next-line import/no-dynamic-require, global-require
const newsData = require(path.join(__dirname, '..', '..', 'newsData.js'));

function main() {
  const entries = Object.entries(newsData || {});
  if (!entries.length) {
    console.log('Seed: newsData.js boş görünüyor, işlem yapılmadı.');
    return;
  }

  const insert = db.prepare(
    `INSERT INTO news (slug, title, image, image_url, date, content)
     VALUES (@slug, @title, @image, @image_url, @date, @content)`
  );

  const existsStmt = db.prepare('SELECT id FROM news WHERE slug = ?');

  let inserted = 0;
  let skipped = 0;

  const tx = db.transaction(() => {
    for (const [slug, item] of entries) {
      if (!slug || !item || !item.title || !item.content) {
        skipped += 1;
        continue;
      }
      const exists = existsStmt.get(String(slug));
      if (exists) {
        skipped += 1;
        continue;
      }
      insert.run({
        slug: String(slug),
        title: String(item.title),
        image: item.image ? String(item.image) : null,
        image_url: item.image ? String(item.image) : null,
        date: item.date ? String(item.date) : null,
        content: String(item.content)
      });
      inserted += 1;
    }
  });

  tx();

  console.log(`Seed tamamlandı. inserted=${inserted}, skipped=${skipped}`);
}

if (require.main === module) main();

