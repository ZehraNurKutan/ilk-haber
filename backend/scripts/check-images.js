const db = require('../db');
const rows = db.prepare(
  'SELECT id, title, image_url, image FROM news LIMIT 5'
).all();
console.log('sample', rows);
const empty = db
  .prepare(
    "SELECT COUNT(*) AS c FROM news WHERE COALESCE(image_url,'')='' AND COALESCE(image,'')=''"
  )
  .get();
console.log('empty_count', empty);
const recent = db
  .prepare(
    "SELECT id, title, substr(image_url,1,90) AS img FROM news WHERE image_url LIKE 'http%' ORDER BY id DESC LIMIT 5"
  )
  .all();
console.log('recent_with_url', recent);
const emptySample = db
  .prepare(
    "SELECT id, title, source, substr(link,1,50) AS link FROM news WHERE COALESCE(image_url,'')='' LIMIT 5"
  )
  .all();
console.log('empty_sample', emptySample);
