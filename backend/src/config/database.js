const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3');
const bcrypt = require('bcryptjs');

const dbPath =
  process.env.DATABASE_PATH ||
  path.join(__dirname, '..', '..', 'database.sqlite');

const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

/** @type {sqlite3.Database | null} */
let rawDb = null;

/** @type {Promise<void>} */
let chain = Promise.resolve();

/**
 * Tek bağlantıda sıralı işlem; eş zamanlı yazma/SQLITE_BUSY riskini düşürür.
 * @template T
 * @param {() => Promise<T>} fn
 * @returns {Promise<T>}
 */
function enqueue(fn) {
  const prev = chain;
  const task = prev.then(fn, fn);
  chain = task.catch(() => {});
  return task;
}

function normalizeBind(parts) {
  if (parts.length === 1) {
    const a = parts[0];
    if (
      a !== null &&
      typeof a === 'object' &&
      !Buffer.isBuffer(a) &&
      !Array.isArray(a)
    ) {
      return a;
    }
  }
  return parts;
}

function execBare(sql) {
  return new Promise((resolve, reject) => {
    rawDb.exec(sql, (err) => (err ? reject(err) : resolve()));
  });
}

function runBare(sql, ...parts) {
  const binds = normalizeBind(parts);
  return new Promise((resolve, reject) => {
    rawDb.run(sql, binds, function onRun(err) {
      if (err) reject(err);
      else
        resolve({ changes: this.changes, lastInsertRowid: this.lastID });
    });
  });
}

function getBare(sql, ...parts) {
  const binds = normalizeBind(parts);
  return new Promise((resolve, reject) => {
    rawDb.get(sql, binds, (err, row) => (err ? reject(err) : resolve(row)));
  });
}

function allBare(sql, ...parts) {
  const binds = normalizeBind(parts);
  return new Promise((resolve, reject) => {
    rawDb.all(sql, binds, (err, rows) =>
      err ? reject(err) : resolve(rows || [])
    );
  });
}

const SCHEMA_SQL = `
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      avatar TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      color TEXT DEFAULT '#e63946',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS news (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      summary TEXT,
      content TEXT NOT NULL,
      cover_image TEXT,
      category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      status TEXT DEFAULT 'draft',
      views INTEGER DEFAULT 0,
      is_featured INTEGER DEFAULT 0,
      published_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      original_url TEXT,
      source_name TEXT
    );

    CREATE TABLE IF NOT EXISTS news_tags (
      news_id INTEGER REFERENCES news(id) ON DELETE CASCADE,
      tag_id  INTEGER REFERENCES tags(id) ON DELETE CASCADE,
      PRIMARY KEY (news_id, tag_id)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      news_id INTEGER REFERENCES news(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      parent_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS view_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      news_id INTEGER REFERENCES news(id) ON DELETE CASCADE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_news_status ON news(status);
    CREATE INDEX IF NOT EXISTS idx_news_category ON news(category_id);
    CREATE INDEX IF NOT EXISTS idx_news_published ON news(published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_comments_news ON comments(news_id);
    CREATE INDEX IF NOT EXISTS idx_view_events_created ON view_events(created_at);

    CREATE TABLE IF NOT EXISTS yorumlar (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      haber_id INTEGER,
      haber_baslik TEXT,
      ad TEXT,
      email TEXT,
      yorum TEXT,
      durum TEXT DEFAULT 'bekliyor',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_yorumlar_durum ON yorumlar(durum);
    CREATE INDEX IF NOT EXISTS idx_yorumlar_created ON yorumlar(created_at);
  `;

async function seedDefaults() {
  const userRow = await getBare('SELECT COUNT(*) AS c FROM users');
  if (userRow.c === 0) {
    const hash = bcrypt.hashSync('Admin123!', 12);
    await runBare(
      `
      INSERT INTO users (username, email, password, role)
      VALUES (@username, @email, @password, @role)
    `,
      {
        '@username': 'admin',
        '@email': 'admin@example.com',
        '@password': hash,
        '@role': 'admin'
      }
    );
    // eslint-disable-next-line no-console
    console.log('[seed] Varsayılan admin: admin@example.com / Admin123!');
  }

  const envEmail = process.env.ADMIN_EMAIL
    ? String(process.env.ADMIN_EMAIL).trim().toLowerCase()
    : '';
  const envPass = process.env.ADMIN_SIFRE ? String(process.env.ADMIN_SIFRE) : '';
  if (envEmail && envPass && envEmail.includes('@')) {
    const existingEnv = await getBare(
      'SELECT id FROM users WHERE lower(email) = ?',
      envEmail
    );
    if (!existingEnv) {
      let username =
        envEmail.split('@')[0].replace(/[^a-z0-9_]/gi, '') || 'yonetici';
      const taken = await getBare(
        'SELECT id FROM users WHERE username = ?',
        username
      );
      if (taken) username += '2';
      const hash = bcrypt.hashSync(envPass, 12);
      await runBare(
        `INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, 'admin')`,
        username,
        envEmail,
        hash
      );
      console.log('[seed] .env admin hesabı oluşturuldu:', envEmail);
    }
  }

  const catRow = await getBare('SELECT COUNT(*) AS c FROM categories');
  if (catRow.c === 0) {
    await runBare(
      `INSERT INTO categories (name, slug, color) VALUES (@name, @slug, @color)`,
      { '@name': 'Gündem', '@slug': 'gundem', '@color': '#d4002a' }
    );
    await runBare(
      `INSERT INTO categories (name, slug, color) VALUES (@name, @slug, @color)`,
      { '@name': 'Ekonomi', '@slug': 'ekonomi', '@color': '#0c2340' }
    );
    await runBare(
      `INSERT INTO categories (name, slug, color) VALUES (@name, @slug, @color)`,
      { '@name': 'Dünya', '@slug': 'dunya', '@color': '#1565c0' }
    );
    // eslint-disable-next-line no-console
    console.log('[seed] Örnek kategoriler oluşturuldu (gundem, ekonomi, dunya).');
  }

  const extraCategories = [
    ['Spor', 'spor', '#1b5e20'],
    ['Teknoloji', 'teknoloji', '#6a1b9a'],
    ['Magazin', 'magazin', '#ad1457']
  ];
  for (const [name, slug, color] of extraCategories) {
    const existing = await getBare(
      'SELECT id FROM categories WHERE slug = ?',
      slug
    );
    if (!existing) {
      await runBare(
        `INSERT INTO categories (name, slug, color) VALUES (?, ?, ?)`,
        name,
        slug,
        color
      );
    }
  }
}

let initPromise;

function init() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    await new Promise((resolve, reject) => {
      rawDb = new sqlite3.Database(dbPath, (err) =>
        err ? reject(err) : resolve()
      );
    });
    await execBare('PRAGMA journal_mode=WAL');
    await execBare('PRAGMA foreign_keys=ON');
    await execBare(SCHEMA_SQL);
    await seedDefaults();
    // eslint-disable-next-line no-console
    console.log('[db] SQLite hazır:', dbPath);
  })();

  return initPromise;
}

/**
 * Tek transaction; callback içinde `tx.get/run/all` sırayla aynı kuyruk slotunda çalışır.
 * @template T
 * @param {(tx: { get: typeof getBare, run: typeof runBare, all: typeof allBare }) => Promise<T>} fn
 */
async function transaction(fn) {
  return enqueue(async () => {
    await runBare('BEGIN');
    const tx = {
      get: (...a) => getBare(...a),
      run: (...a) => runBare(...a),
      all: (...a) => allBare(...a)
    };
    try {
      const out = await fn(tx);
      await runBare('COMMIT');
      return out;
    } catch (e) {
      await runBare('ROLLBACK').catch(() => {});
      throw e;
    }
  });
}

function exec(sql) {
  return enqueue(() => execBare(sql));
}

function run(sql, ...params) {
  return enqueue(() => runBare(sql, ...params));
}

function get(sql, ...params) {
  return enqueue(() => getBare(sql, ...params));
}

function all(sql, ...params) {
  return enqueue(() => allBare(sql, ...params));
}

/**
 * Scriptler için (ör. seed); çağrıldıktan sonra bir sonraki `init()` yeni bağlantı açar.
 */
function close() {
  return enqueue(async () => {
    if (!rawDb) return;
    await new Promise((resolve, reject) => {
      const d = rawDb;
      rawDb = null;
      d.close((err) => (err ? reject(err) : resolve()));
    });
    initPromise = null;
    chain = Promise.resolve();
  });
}

module.exports = {
  init,
  close,
  exec,
  run,
  get,
  all,
  transaction
};
