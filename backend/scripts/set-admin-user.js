const path = require('path');
const sqlite3 = require('sqlite3');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '..', 'database.sqlite');
const email = 'nurkutan34@gmail.com'.toLowerCase();
const password = 'Zehra.010334';
const username = 'nurkutan';

const db = new sqlite3.Database(dbPath);

async function main() {
  const hash = bcrypt.hashSync(password, 12);
  const prefer = await new Promise((res, rej) => {
    db.get(
      `SELECT id, email FROM users WHERE email IN ('admin@haberport.com', 'admin@example.com') OR role = 'admin' ORDER BY CASE WHEN email = 'admin@haberport.com' THEN 0 WHEN role = 'admin' THEN 1 ELSE 2 END, id LIMIT 1`,
      (e, row) => (e ? rej(e) : res(row))
    );
  });
  const admin = prefer;

  if (!admin) {
    await new Promise((res, rej) => {
      db.run(
        `INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, 'admin')`,
        [username, email, hash],
        (e) => (e ? rej(e) : res())
      );
    });
    console.log('[set-admin] Yeni admin oluşturuldu:', email);
    return;
  }

  const dup = await new Promise((res, rej) => {
    db.get(
      `SELECT id FROM users WHERE lower(email) = ? AND id != ?`,
      [email, admin.id],
      (e, row) => (e ? rej(e) : res(row))
    );
  });
  if (dup) {
    throw new Error('Bu e-posta başka bir kullanıcıda kayıtlı (id ' + dup.id + ')');
  }

  await new Promise((res, rej) => {
    db.run(
      `UPDATE users SET username = ?, email = ?, password = ?, role = 'admin' WHERE id = ?`,
      [username, email, hash, admin.id],
      function (e) {
        if (e) rej(e);
        else res(this.changes);
      }
    );
  });

  console.log('[set-admin] Güncellendi (id ' + admin.id + '):', email);
  console.log('[set-admin] Şifre ayarlandı.');
}

main()
  .catch((e) => {
    console.error('[set-admin] Hata:', e.message);
    process.exitCode = 1;
  })
  .finally(() => db.close());
