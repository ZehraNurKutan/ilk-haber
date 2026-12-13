const path = require('path');
let Database;
try {
  Database = require('better-sqlite3');
} catch (e) {
  console.warn("\n[SİSTEM UYARISI] 'better-sqlite3' modülü işletim sisteminizde (Node v24) derlenemedi.");
  console.warn("[SİSTEM UYARISI] Backend çökmemesi için veritabanı 'Mock (Yedek)' modunda başlatılıyor.\n");
}

let db;
let dbInstance = null;

if (Database) {
  try {
    const dbPath = path.join(__dirname, 'saha.db');
    dbInstance = new Database(dbPath);
    console.log("[SİSTEM] SQLite veritabanı başarıyla bağlandı.");
  } catch(e) {
    console.warn("\n[SİSTEM UYARISI] 'better-sqlite3' modülü işletim sisteminizde (Node v24) derlenemedi.");
    console.warn("[SİSTEM UYARISI] Backend çökmemesi için veritabanı 'Mock (Yedek)' modunda başlatılıyor.\n");
    Database = null; // tetiklemesi için null'a çekiyoruz
  }
}

if (Database && dbInstance) {
  db = dbInstance;

  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  function ensureSchema() {
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS news (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        summary TEXT,
        tags TEXT NOT NULL DEFAULT '[]',
        image_url TEXT,
        category_id INTEGER,
        author_id INTEGER,
        view_count INTEGER DEFAULT 0,
        is_published INTEGER DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        news_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (news_id) REFERENCES news(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);

    const cols = db.prepare(`PRAGMA table_info(news)`).all().map((c) => c.name);
    if (!cols.includes('slug')) {
      db.exec(`ALTER TABLE news ADD COLUMN slug TEXT`);
    }
    if (!cols.includes('date')) {
      db.exec(`ALTER TABLE news ADD COLUMN date TEXT`);
    }
    if (!cols.includes('image')) {
      db.exec(`ALTER TABLE news ADD COLUMN image TEXT`);
    }
    if (!cols.includes('tags')) {
      db.exec(`ALTER TABLE news ADD COLUMN tags TEXT NOT NULL DEFAULT '[]'`);
    }
    if (!cols.includes('created_at')) {
      db.exec(`ALTER TABLE news ADD COLUMN created_at TEXT NOT NULL DEFAULT (datetime('now'))`);
    }
    if (!cols.includes('source')) {
      db.exec(`ALTER TABLE news ADD COLUMN source TEXT`);
    }
    if (!cols.includes('link')) {
      db.exec(`ALTER TABLE news ADD COLUMN link TEXT`);
    }
    if (!cols.includes('published_at')) {
      db.exec(`ALTER TABLE news ADD COLUMN published_at TEXT`);
    }

    db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_news_slug_unique ON news(slug)`);
    try {
      db.exec(
        `CREATE UNIQUE INDEX IF NOT EXISTS idx_news_link_unique ON news(link) WHERE link IS NOT NULL AND link != ''`
      );
    } catch (_) {
      /* yok say */
    }
  }

  ensureSchema();
} else {
  // Eğer SQLite çalışmazsa, API'lerin çökmemesi için sahte (mock) db nesnesi
  db = {
    prepare: () => ({
      all: () => [],
      get: () => null,
      run: () => ({ changes: 0, lastInsertRowid: 0 })
    }),
    exec: () => {},
    transaction: (fn) => fn
  };
}

module.exports = db;
