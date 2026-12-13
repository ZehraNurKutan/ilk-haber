/**
 * admin@haberport.com kullanıcısının rolünü admin yapar.
 * Kullanım: node makeadmin.js
 */
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const db = require('./src/config/database');

const EMAIL = 'admin@haberport.com';

async function main() {
  try {
    await db.init();
    const row = await db.get(
      'SELECT id, username, email, role FROM users WHERE email = ?',
      EMAIL
    );
    if (!row) {
      console.error('[makeadmin] Kullanıcı bulunamadı:', EMAIL);
      process.exitCode = 1;
      return;
    }
    const info = await db.run(
      `UPDATE users SET role = 'admin' WHERE email = ?`,
      EMAIL
    );
    const after = await db.get(
      'SELECT id, username, email, role FROM users WHERE email = ?',
      EMAIL
    );
    console.log(
      '[makeadmin] Güncellendi:',
      after.email,
      '→ rol:',
      after.role,
      '(satır:',
      info.changes,
      ')'
    );
  } catch (e) {
    console.error('[makeadmin] Hata:', e.message);
    process.exitCode = 1;
  } finally {
    await db.close().catch(() => {});
  }
}

main();
