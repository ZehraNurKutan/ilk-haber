const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('../db');

const dataDir = __dirname;
const newsPath = path.join(dataDir, 'haberler.json');
const usersPath = path.join(dataDir, 'users.json');
const commentsPath = path.join(dataDir, 'comments.json');
const contactsPath = path.join(dataDir, 'contacts.json');

const readJson = (filePath, fallback) => {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = raw && raw.trim() ? JSON.parse(raw) : fallback;
    return parsed;
  } catch {
    return fallback;
  }
};

const news = readJson(newsPath, []);
const users = readJson(usersPath, []);
const comments = readJson(commentsPath, []);
const contacts = readJson(contactsPath, []);

db.prepare('DELETE FROM news').run();
db.prepare('DELETE FROM users').run();
db.prepare('DELETE FROM comments').run();
db.prepare('DELETE FROM contacts').run();

const insertNews = db.prepare(`
  INSERT INTO news (id, title, slug, category, summary, content, image, author, date, hits, featured, status, tags)
  VALUES (@id, @title, @slug, @category, @summary, @content, @image, @author, @date, @hits, @featured, @status, @tags)
`);

const insertManyNews = db.transaction((batch) => {
  for (const item of batch) insertNews.run(item);
});

const slugCounts = new Map();
const makeUniqueSlug = (baseSlug) => {
  const normalized = String(baseSlug || '').trim() || 'haber';
  const current = slugCounts.get(normalized) || 0;
  slugCounts.set(normalized, current + 1);
  return current === 0 ? normalized : `${normalized}-${current + 1}`;
};

const normalizedNews = Array.isArray(news)
  ? news.map((item, idx) => ({
      id: idx + 1,
      title: item.title || `Haber ${idx + 1}`,
      slug: makeUniqueSlug(item.slug || `haber-${idx + 1}`),
      category: item.category || 'gundem',
      summary: item.summary || item.title || '',
      content: item.content || item.summary || item.title || '',
      image: item.image || 'https://picsum.photos/seed/news/800/500',
      author: item.author || 'Haber Merkezi',
      date: item.date || '2026-04-29',
      hits: Number.isFinite(Number(item.hits)) ? Number(item.hits) : 0,
      featured: item.featured ? 1 : 0,
      status: item.status === 'draft' ? 'draft' : 'published',
      tags: JSON.stringify(Array.isArray(item.tags) ? item.tags : [])
    }))
  : [];

for (let i = 0; i < normalizedNews.length; i += 500) {
  insertManyNews(normalizedNews.slice(i, i + 500));
}

const insertUser = db.prepare(`
  INSERT INTO users (id, name, email, passwordHash, role, banned, createdAt)
  VALUES (@id, @name, @email, @passwordHash, @role, @banned, @createdAt)
`);
const txUsers = db.transaction((rows) => rows.forEach((row) => insertUser.run(row)));
txUsers(
  (Array.isArray(users) ? users : []).map((u) => ({
    id: u.id || crypto.randomUUID(),
    name: u.name || 'Kullanıcı',
    email: u.email || `${crypto.randomUUID()}@example.com`,
    passwordHash: u.passwordHash || '',
    role: u.role || 'user',
    banned: u.banned ? 1 : 0,
    createdAt: u.createdAt || new Date().toISOString()
  }))
);

const insertComment = db.prepare(`
  INSERT INTO comments (id, slug, name, email, comment, date, approved)
  VALUES (@id, @slug, @name, @email, @comment, @date, @approved)
`);
const txComments = db.transaction((rows) => rows.forEach((row) => insertComment.run(row)));
txComments(
  (Array.isArray(comments) ? comments : []).map((c) => ({
    id: c.id || crypto.randomUUID(),
    slug: c.slug || '',
    name: c.name || 'Anonim',
    email: c.email || '',
    comment: c.comment || '',
    date: c.date || new Date().toISOString(),
    approved: c.approved ? 1 : 0
  }))
);

const insertContact = db.prepare(`
  INSERT INTO contacts (id, name, email, message, createdAt)
  VALUES (@id, @name, @email, @message, @createdAt)
`);
const txContacts = db.transaction((rows) => rows.forEach((row) => insertContact.run(row)));
txContacts(
  (Array.isArray(contacts) ? contacts : []).map((c) => ({
    id: c.id || crypto.randomUUID(),
    name: c.name || 'Anonim',
    email: c.email || '',
    message: c.message || '',
    createdAt: c.createdAt || new Date().toISOString()
  }))
);

console.log('SQLite seed tamamlandı');
console.log('news:', normalizedNews.length);
console.log('users:', Array.isArray(users) ? users.length : 0);
console.log('comments:', Array.isArray(comments) ? comments.length : 0);
console.log('contacts:', Array.isArray(contacts) ? contacts.length : 0);
