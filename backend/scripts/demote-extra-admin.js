const path = require('path');
const sqlite3 = require('sqlite3');
const db = new sqlite3.Database(path.join(__dirname, '..', 'database.sqlite'));

db.run(
  `UPDATE users SET role = 'editor' WHERE email = 'admin@haberport.com'`,
  function (err) {
    if (err) console.error(err.message);
    else console.log('admin@haberport.com → editor (changes:', this.changes, ')');
    db.close();
  }
);
