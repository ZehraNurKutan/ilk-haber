-- SQLite: Haber özet/alıntı için summary ve tags eksikse eklenmesi gereken sütunlar.
-- Projede ALTER IF NOT EXISTS yoktur; güvenli uygulama için `node backend/scripts/migrate-news-ai-columns.js` kullanın.

-- Örnek (mevcut veritabanınızda sütun yoksa elle çalıştırın):
-- ALTER TABLE news ADD COLUMN summary TEXT;
-- ALTER TABLE news ADD COLUMN tags TEXT NOT NULL DEFAULT '[]';
