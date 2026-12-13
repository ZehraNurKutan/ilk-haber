/**
 * SQLite: `news` tablosunda summary ve tags sütunu yoksa ekler (idempotent).
 * Çalıştırma: node backend/scripts/migrate-news-ai-columns.js
 */
const db = require('../db');

function hasColumn(table, columnName) {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all();
  return rows.some((r) => r.name === columnName);
}

try {
  if (!hasColumn('news', 'summary')) {
    db.exec('ALTER TABLE news ADD COLUMN summary TEXT');
    console.log('Eklendi: news.summary');
  } else {
    console.log('Zaten var: news.summary');
  }

  if (!hasColumn('news', 'tags')) {
    db.exec(`ALTER TABLE news ADD COLUMN tags TEXT NOT NULL DEFAULT '[]'`);
    console.log('Eklendi: news.tags');
  } else {
    console.log('Zaten var: news.tags');
  }

  console.log('migrate-news-ai-columns tamamlandı.');
} catch (err) {
  console.error(err);
  process.exit(1);
}
