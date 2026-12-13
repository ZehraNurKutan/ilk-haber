const fs = require('fs');
const path = require('path');
const db = require('../db');

const schemaPath = path.join(__dirname, '..', 'sql', 'schema.sql');
const schemaSql = fs.readFileSync(schemaPath, 'utf8');

db.exec(schemaSql);
db.prepare(
  `INSERT INTO settings (id, siteName, siteDescription, contactEmail, twitter, instagram, youtube)
   VALUES (1, 'HaberBlog', '', '', '', '', '')
   ON CONFLICT(id) DO NOTHING`
).run();

console.log('Migration tamamlandı: SQLite şeması uygulandı.');
