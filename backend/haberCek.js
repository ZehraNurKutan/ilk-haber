/**
 * RSS → saha.db (better-sqlite3)
 * Başlık, içerik (content/description), görsel, tarih, kaynak
 */
const path = require('path');
const crypto = require('crypto');
const Parser = require('rss-parser');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const db = require('./db');
const gorselCek = require('./gorselCek');

const OG_FETCH_MAX = Math.min(
  80,
  Math.max(0, parseInt(process.env.RSS_OG_IMAGE_MAX, 10) || 25)
);

const RSS_FEEDS = [
  { url: 'https://www.hurriyet.com.tr/rss/anasayfa' },
  { url: 'https://www.sabah.com.tr/rss/anasayfa.xml' },
  { url: 'https://www.milliyet.com.tr/rss/rssNew/anasayfaRss.xml' },
  { url: 'https://www.ntv.com.tr/son-dakika.rss' },
  { url: 'https://www.cnnturk.com/feed/rss/main/news' },
  { url: 'https://www.haberturk.com/rss' },
  { url: 'https://www.trthaber.com/sondakika.rss' },
  { url: 'https://www.yenisafak.com/rss' },
  { url: 'https://www.aa.com.tr/tr/rss/default?cat=guncel' },
  { url: 'https://www.hurriyet.com.tr/rss/spor', category: 'spor' },
  { url: 'https://www.milliyet.com.tr/rss/rssNew/sporRss.xml', category: 'spor' },
  { url: 'https://www.sabah.com.tr/rss/spor.xml', category: 'spor' },
  { url: 'https://www.aa.com.tr/tr/rss/default?cat=spor', category: 'spor' }
];

if (process.env.EXTRA_RSS_URLS) {
  String(process.env.EXTRA_RSS_URLS)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((u) => RSS_FEEDS.push({ url: u }));
}

const rssParser = new Parser({
  timeout: 20000,
  headers: {
    'User-Agent': 'Mozilla/5.0 (compatible; HaberBot/1.0)',
    Accept: 'application/rss+xml, application/xml, text/xml, */*'
  },
  customFields: {
    item: [
      ['media:content', 'mediaContents', { keepArray: true }],
      ['media:thumbnail', 'mediaThumbnails', { keepArray: true }],
      ['media:group', 'mediaGroup'],
      ['enclosure', 'enclosures', { keepArray: true }]
    ]
  }
});

let syncing = false;

function stripHtml(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function firstImgSrc(html) {
  const re = /<img[^>]+src=["']([^"']+)["']/gi;
  let m;
  const htmlStr = String(html || '');
  while ((m = re.exec(htmlStr))) {
    const src = m[1].trim();
    if (src && !/logo|icon|avatar|1x1|pixel/i.test(src)) return src;
  }
  return '';
}

function pickMediaUrl(val) {
  if (val == null) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'object') {
    if (val.url) return String(val.url).trim();
    if (val.href) return String(val.href).trim();
    if (val.$ && val.$.url) return String(val.$.url).trim();
  }
  return '';
}

function isUsableImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const u = url.trim();
  if (!/^https?:\/\//i.test(u)) return false;
  if (/logo\.(png|jpe?g|svg|webp)/i.test(u)) return false;
  if (/hurriyet-logo|favicon|sprite|placeholder\.gif/i.test(u)) return false;
  return true;
}

/** RSS: enclosure, media:*, content img, itunes:image */
function extractRssImage(item) {
  const candidates = [];

  candidates.push(pickMediaUrl(item.enclosure));
  if (Array.isArray(item.enclosures)) {
    item.enclosures.forEach((e) => candidates.push(pickMediaUrl(e)));
  }

  const mc = item['media:content'];
  if (Array.isArray(mc)) mc.forEach((m) => candidates.push(pickMediaUrl(m)));
  else candidates.push(pickMediaUrl(mc));

  if (Array.isArray(item.mediaContents)) {
    item.mediaContents.forEach((m) => {
      candidates.push(pickMediaUrl(m));
      const thumbs = m['media:thumbnail'];
      if (Array.isArray(thumbs)) thumbs.forEach((t) => candidates.push(pickMediaUrl(t)));
      else candidates.push(pickMediaUrl(thumbs));
    });
  }

  const mt = item['media:thumbnail'] || item.mediaThumbnails;
  if (Array.isArray(mt)) mt.forEach((t) => candidates.push(pickMediaUrl(t)));
  else candidates.push(pickMediaUrl(mt));

  if (item.itunes && item.itunes.image) {
    candidates.push(pickMediaUrl(item.itunes.image));
  }

  if (item.image) {
    candidates.push(pickMediaUrl(item.image));
    if (typeof item.image === 'object' && item.image.url) {
      candidates.push(String(item.image.url).trim());
    }
  }

  const html =
    item['content:encoded'] ||
    item.contentEncoded ||
    item.content ||
    item.summary ||
    '';
  candidates.push(firstImgSrc(html));

  for (const c of candidates) {
    if (isUsableImageUrl(c)) return c.trim();
  }
  return '';
}

function feedSourceName(feedUrl, item) {
  const fromItem = item.creator || item.author || '';
  if (fromItem) return String(fromItem).trim().slice(0, 120);
  try {
    const host = new URL(feedUrl).hostname.replace(/^www\./, '');
    return host;
  } catch (_) {
    return 'RSS';
  }
}

function parseItemDate(item) {
  if (item.isoDate) {
    const d = new Date(item.isoDate);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  if (item.pubDate) {
    const d = new Date(item.pubDate);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return new Date().toISOString();
}

async function rssItemToRow(item, feedUrl) {
  const title = stripHtml(item.title);
  if (!title) return null;

  const link = String(item.link || item.guid || '').trim();
  if (!link) return null;

  const rawHtml =
    item['content:encoded'] ||
    item.contentEncoded ||
    item.content ||
    '';

  const snippet =
    stripHtml(item.contentSnippet) ||
    (stripHtml(rawHtml) ? stripHtml(rawHtml).slice(0, 400) : title.slice(0, 220));

  let content = String(rawHtml || '').trim();
  if (!content) {
    content = snippet ? `<p>${snippet.replace(/</g, '&lt;')}</p>` : `<p>${title}</p>`;
  }

  let image = extractRssImage(item);
  const published = parseItemDate(item);
  const source = feedSourceName(feedUrl, item);

  return {
    title,
    content,
    summary: snippet,
    image_url: image,
    image,
    date: published,
    published_at: published,
    source,
    link,
    _needsOg: !image
  };
}

async function resolveOgImage(link) {
  if (!link || process.env.RSS_FETCH_OG === '0') return '';
  try {
    const img = await gorselCek(link, { timeout: 9000 });
    return isUsableImageUrl(img) ? img.trim() : '';
  } catch (_) {
    return '';
  }
}

async function backfillMissingImages(limit) {
  const max = limit == null ? OG_FETCH_MAX : limit;
  if (!max) return 0;
  const rows = db
    .prepare(
      `
      SELECT id, link FROM news
      WHERE COALESCE(image_url, '') = '' AND COALESCE(image, '') = ''
        AND link IS NOT NULL AND trim(link) != ''
      ORDER BY id DESC
      LIMIT ?
    `
    )
    .all(max);
  const upd = db.prepare(
    `UPDATE news SET image_url = ?, image = ? WHERE id = ?`
  );
  let ok = 0;
  for (const row of rows) {
    // eslint-disable-next-line no-await-in-loop
    const img = await resolveOgImage(row.link);
    if (img) {
      upd.run(img, img, row.id);
      ok += 1;
    }
    // eslint-disable-next-line no-await-in-loop
    await new Promise((r) => setTimeout(r, 250));
  }
  if (ok) console.log(`[haberCek] og:image ile ${ok} kayıt güncellendi`);
  return ok;
}

function ensureSahaNewsColumns() {
  if (!db || typeof db.prepare !== 'function') {
    throw new Error('saha.db kullanılamıyor — better-sqlite3 kurulu olmalı');
  }
  const cols = db.prepare('PRAGMA table_info(news)').all().map((c) => c.name);
  if (!cols.includes('source')) db.exec('ALTER TABLE news ADD COLUMN source TEXT');
  if (!cols.includes('link')) db.exec('ALTER TABLE news ADD COLUMN link TEXT');
  if (!cols.includes('published_at')) {
    db.exec('ALTER TABLE news ADD COLUMN published_at TEXT');
  }
  if (!cols.includes('category_slug')) {
    db.exec('ALTER TABLE news ADD COLUMN category_slug TEXT');
  }
}

function looksLikeSports(title, source, link) {
  const blob = `${title || ''} ${source || ''}`.toLocaleLowerCase('tr-TR');
  if (
    /spor|futbol|basketbol|basket|galatasaray|fenerbah|beşiktaş|besiktas|trabzonspor|süper lig|super lig|voleybol|tenis|\bnba\b|uefa|hakem|transfer/.test(
      blob
    )
  ) {
    return true;
  }
  return /\/spor|sporarena|ntvspor|fanatik/i.test(String(link || ''));
}

function inferCategorySlug(title, source, feedCategory) {
  const forced = feedCategory ? String(feedCategory).trim().toLowerCase() : '';
  if (forced && forced !== 'spor') return forced;
  if (forced === 'spor' && looksLikeSports(title, source, '')) return 'spor';
  const blob = `${title || ''} ${source || ''}`.toLocaleLowerCase('tr-TR');
  if (
    /spor|futbol|basketbol|basket|galatasaray|fenerbah|beşiktaş|besiktas|trabzonspor|süper lig|super lig|voleybol|tenis|\bnba\b|uefa/.test(
      blob
    )
  ) {
    return 'spor';
  }
  if (/ekonomi|borsa|dolar|euro|altın|altin|faiz|enflasyon/.test(blob)) {
    return 'ekonomi';
  }
  if (/dünya|dunya|ukrayna|rusya|trump|netanyahu/.test(blob)) {
    return 'dunya';
  }
  if (/teknoloji|yapay zeka|yazılım|yazilim/.test(blob)) {
    return 'teknoloji';
  }
  return 'gundem';
}

function repairMistaggedSports() {
  const rows = db
    .prepare(
      `SELECT id, title, source, link FROM news WHERE category_slug = 'spor'`
    )
    .all();
  const upd = db.prepare(`UPDATE news SET category_slug = ? WHERE id = ?`);
  let fixed = 0;
  for (const row of rows) {
    if (looksLikeSports(row.title, row.source, row.link)) continue;
    upd.run(inferCategorySlug(row.title, row.source, null), row.id);
    fixed += 1;
  }
  if (fixed) console.log(`[haberCek] Spor etiketi düzeltildi: ${fixed}`);
}

function backfillCategories() {
  const rows = db
    .prepare(
      `SELECT id, title, source FROM news
       WHERE category_slug IS NULL OR trim(category_slug) = ''`
    )
    .all();
  const upd = db.prepare(`UPDATE news SET category_slug = ? WHERE id = ?`);
  for (const row of rows) {
    upd.run(inferCategorySlug(row.title, row.source, null), row.id);
  }
  if (rows.length) {
    console.log(`[haberCek] Kategori atandı: ${rows.length} haber`);
  }
}

function slugFromTitle(title) {
  const base = String(title)
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[\s\W-]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  const hash = crypto.createHash('md5').update(title).digest('hex').slice(0, 8);
  return `${base || 'haber'}-${hash}`;
}

async function haberCek() {
  if (!db || typeof db.prepare !== 'function') {
    console.warn('[haberCek] saha.db yok; RSS atlanıyor.');
    return;
  }
  if (syncing) {
    console.log('[haberCek] Önceki senkron sürüyor');
    return;
  }

  syncing = true;
  let added = 0;
  let seen = 0;
  let ogFetched = 0;

  try {
    ensureSahaNewsColumns();
    backfillCategories();
    repairMistaggedSports();

    const insert = db.prepare(`
      INSERT INTO news (
        title, content, summary, image_url, image, date, source, link,
        published_at, slug, tags, is_published, created_at, category_slug
      ) VALUES (
        @title, @content, @summary, @image_url, @image, @date, @source, @link,
        @published_at, @slug, '[]', 1, datetime('now'), @category_slug
      )
    `);

    const existsLink = db.prepare(
      `SELECT id, image_url, image, category_slug FROM news WHERE link = ? LIMIT 1`
    );
    const existsTitle = db.prepare(
      `SELECT id, image_url, image, category_slug FROM news WHERE title = ? LIMIT 1`
    );
    const updateImage = db.prepare(
      `UPDATE news SET image_url = ?, image = ? WHERE id = ?`
    );
    const updateCategory = db.prepare(
      `UPDATE news SET category_slug = ? WHERE id = ?`
    );

    for (const feedDef of RSS_FEEDS) {
      const feedUrl = feedDef.url;
      try {
        // eslint-disable-next-line no-await-in-loop
        const feed = await rssParser.parseURL(feedUrl);
        const items = feed.items || [];
        console.log(`[haberCek] RSS ${feedUrl} → ${items.length} öğe`);

        for (const item of items) {
          seen += 1;
          // eslint-disable-next-line no-await-in-loop
          const row = await rssItemToRow(item, feedUrl);
          if (!row) continue;

          let categorySlug = inferCategorySlug(
            row.title,
            row.source,
            feedDef.category
          );
          if (
            feedDef.category === 'spor' &&
            looksLikeSports(row.title, row.source, row.link)
          ) {
            categorySlug = 'spor';
          }
          row.category_slug = categorySlug;

          const byLink = existsLink.get(row.link);
          if (byLink) {
            if (
              feedDef.category &&
              byLink.category_slug !== categorySlug
            ) {
              updateCategory.run(categorySlug, byLink.id);
            }
            const hasImg =
              (byLink.image_url && String(byLink.image_url).trim()) ||
              (byLink.image && String(byLink.image).trim());
            if (!hasImg && row.image_url) {
              updateImage.run(row.image_url, row.image, byLink.id);
            } else if (
              !hasImg &&
              row._needsOg &&
              ogFetched < OG_FETCH_MAX
            ) {
              // eslint-disable-next-line no-await-in-loop
              const og = await resolveOgImage(row.link);
              ogFetched += 1;
              if (og) updateImage.run(og, og, byLink.id);
            }
            continue;
          }

          const byTitle = existsTitle.get(row.title);
          if (byTitle) {
            if (feedDef.category && byTitle.category_slug !== categorySlug) {
              updateCategory.run(categorySlug, byTitle.id);
            }
            const hasImg =
              (byTitle.image_url && String(byTitle.image_url).trim()) ||
              (byTitle.image && String(byTitle.image).trim());
            if (!hasImg && row.image_url) {
              updateImage.run(row.image_url, row.image, byTitle.id);
            }
            continue;
          }

          let imageUrl = row.image_url;
          if (!imageUrl && row._needsOg && ogFetched < OG_FETCH_MAX) {
            // eslint-disable-next-line no-await-in-loop
            imageUrl = await resolveOgImage(row.link);
            ogFetched += 1;
          }

          try {
            insert.run({
              title: row.title,
              content: row.content,
              summary: row.summary,
              image_url: imageUrl || null,
              image: imageUrl || null,
              date: row.date,
              published_at: row.published_at,
              source: row.source,
              link: row.link,
              slug: slugFromTitle(row.title),
              category_slug: row.category_slug
            });
            added += 1;
          } catch (e) {
            if (!String(e.message).includes('UNIQUE')) {
              console.warn('[haberCek] INSERT:', e.message);
            }
          }
        }
      } catch (e) {
        console.warn('[haberCek] Feed hata:', feedUrl, e.message);
      }

      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 400));
    }

    // eslint-disable-next-line no-await-in-loop
    await backfillMissingImages(OG_FETCH_MAX);

    console.log(
      `[haberCek] Bitti. İncelenen: ${seen}, yeni: ${added}, og:${ogFetched} | ${new Date().toLocaleString('tr-TR')}`
    );
  } finally {
    syncing = false;
  }
}

function start() {
  const cron = require('node-cron');
  (async () => {
    console.log('[haberCek] RSS → saha.db senkronu başlıyor…');
    await haberCek();
    cron.schedule(
      '0 */2 * * *',
      () => {
        haberCek().catch((e) => console.error('[haberCek]', e));
      },
      { timezone: 'Europe/Istanbul' }
    );
    console.log('[haberCek] Cron: her 2 saat');
  })().catch((e) => console.error('[haberCek] Başlatma:', e));
}

module.exports = {
  haberCek,
  start,
  syncAllFeeds: haberCek,
  backfillMissingImages,
  extractRssImage,
  RSS_FEEDS,
  RSS_URLS: RSS_FEEDS.map((f) => f.url)
};
