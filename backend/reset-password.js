/**
 * Kullanıcı şifresini bcrypt ile günceller.
 *
 * Örnekler:
 *   node reset-password.js admin@haberport.com yeni123
 *   set DATABASE_PATH=saha.db&& node reset-password.js admin@haberport.com yeni123
 *
 * Not: npm start ile çalışan API varsayılan olarak database.sqlite kullanır (saha.db değil).
 */
const path = require('path');
const sqlite3 = require('sqlite3');
const bcrypt = require('bcryptjs');

const email = (process.argv[2] || process.env.ADMIN_EMAIL || 'admin@haberport.com')
  .trim()
  .toLowerCase();
const newPassword = process.argv[3] || process.env.ADMIN_SIFRE || process.env.NEW_PASSWORD;

const dbPath =
  process.env.DATABASE_PATH ||
  path.join(__dirname, process.argv[4] === '--db' ? process.argv[5] : 'database.sqlite');

if (!newPassword) {
  console.error('Kullanım: node reset-password.js <email> <yeni-şifre> [--db dosya.sqlite]');
  console.error('  veya: set ADMIN_SIFRE=yeni123 && node reset-password.js admin@haberport.com');
  process.exit(1);
}

const db = new sqlite3.Database(path.resolve(dbPath));

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ changes: this.changes, lastID: this.lastID });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
  });
}

async function main() {
  const hash = bcrypt.hashSync(String(newPassword), 12);
  const user = await get(
    'SELECT id, username, email, role FROM users WHERE lower(email) = ?',
    [email]
  );

  if (!user) {
    console.error('[reset-password] Kullanıcı bulunamadı:', email);
    console.error('[reset-password] Veritabanı:', dbPath);
    const all = await new Promise((res, rej) => {
      db.all('SELECT id, email, role FROM users ORDER BY id', (e, rows) =>
        e ? rej(e) : res(rows)
      );
    });
    if (all.length) {
      console.error('[reset-password] Mevcut kullanıcılar:');
      all.forEach((u) => console.error('  -', u.id, u.email, u.role || '(rol yok)'));
    } else {
      console.error('[reset-password] users tablosu boş.');
    }
    process.exitCode = 1;
    return;
  }

  const info = await run('UPDATE users SET password = ? WHERE id = ?', [hash, user.id]);
  console.log('[reset-password] Tamam.');
  console.log('  Veritabanı:', dbPath);
  console.log('  Kullanıcı:', user.email, '(id:', user.id + ', rol:', user.role || '—', ')');
  console.log('  Yeni şifre:', newPassword);
  console.log('  Güncellenen satır:', info.changes);
}

main()
  .catch((e) => {
    console.error('[reset-password] Hata:', e.message);
    process.exitCode = 1;
  })
  .finally(() => db.close());
