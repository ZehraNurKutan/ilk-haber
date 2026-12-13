/**
 * NewsAPI + Türkçe RSS — tüm kaynakları birleştirir, başlığa göre tekrarı atar,
 * INSERT öncesi `news` tablosunu temizler.
 *
 * NewsAPI: pageSize ve sayfa sayısı (ücretsiz planda sayfa 2 reddedilirse NEWSAPI_PAGE_SIZE=50 kullanın).
 * Kullanım: node fetchAllNews.js
 */
const path = require('path');
const crypto = require('crypto');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const axios = require('axios');
const Parser = require('rss-parser');
const db = require('./src/config/database');
const { newsSlug } = require('./src/utils/slug');

const API_KEY =
  process.env.NEWSAPI_KEY || '58444f24367444aa90c516b00309e2a5';

const NEWSAPI_PAGE_SIZE = Math.min(
  100,
  Math.max(1, parseInt(process.env.NEWSAPI_PAGE_SIZE, 10) || 100)
);
/** İstenen: her sorguda page 1 ve 2. Ücretsiz NewsAPI bazen sayfa 2’yi reddeder (max 100 sonuç). */
const NEWSAPI_PAGES = [1, 2];

const NEWS_API_DELAY_MS = 500;
const RSS_DELAY_MS = 350;

const NEWSAPI_QUERIES = [
  'türkiye',
  'ekonomi',
  'spor',
  'teknoloji',
  'dünya',
  'siyaset',
  'fenerbahçe',
  'galatasaray',
  'deprem',
  'sağlık'
];

const RSS_URLS = [
  'https://www.hurriyet.com.tr/rss/anasayfa',
  'https://www.sabah.com.tr/rss/anasayfa.xml',
  'https://www.milliyet.com.tr/rss/rssNew/anasayfaRss.xml',
  'https://www.ntv.com.tr/son-dakika.rss',
  'https://www.cnnturk.com/feed/rss/main/news',
  'https://www.haberturk.com/rss',
  /* BBC Türkçe (feeds.bbci.co.uk/turkish genelde 404) */
  'https://feeds.bbci.co.uk/turkce/rss.xml',
  /* Hedef ≥500 haber için ek Türkçe kaynaklar (NewsAPI kotası dolduğunda) */
  'https://www.trthaber.com/sondakika.rss',
  'https://www.yenisafak.com/rss',
  'https://www.aa.com.tr/tr/rss/default?cat=guncel',
  'https://www.internethaber.com/rss',
  'https://www.milliyet.com.tr/rss/rssNew/gundemRss.xml',
  'https://www.milliyet.com.tr/rss/rssNew/ekonomiRss.xml',
  'https://www.milliyet.com.tr/rss/rssNew/sporRss.xml'
];

if (process.env.EXTRA_RSS_URLS) {
  const extra = String(process.env.EXTRA_RSS_URLS)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  RSS_URLS.push(...extra);
}

const CATEGORY_ROWS = [
  { name: 'Gündem', slug: 'gundem', color: '#d4002a' },
  { name: 'Spor', slug: 'spor', color: '#1b5e20' },
  { name: 'Ekonomi', slug: 'ekonomi', color: '#0c2340' },
  { name: 'Teknoloji', slug: 'teknoloji', color: '#283593' },
  { name: 'Dünya', slug: 'dunya', color: '#1565c0' }
];

const CATEGORY_RULES = [
  {
    slug: 'spor',
    keywords: [
      'fenerbahçe',
      'galatasaray',
      'beşiktaş',
      'şampiyon',
      'basketbol',
      'futbol',
      'fenerbahce',
      'besiktas',
      'sampiyon',
      'maç',
      'spor',
      'gol',
      'lig'
    ]
  },
  {
    slug: 'ekonomi',
    keywords: [
      'merkez bankası',
      'merkez bankasi',
      'enflasyon',
      'ekonomi',
      'piyasa',
      'borsa',
      'faiz',
      'dolar',
      'euro'
    ]
  },
  {
    slug: 'teknoloji',
    keywords: [
      'yapay zeka',
      'sosyal medya',
      'bilgisayar',
      'instagram',
      'teknoloji',
      'uygulama',
      'yazılım',
      'yazilim',
      'internet',
      'samsung',
      'iphone',
      'twitter',
      'insansız',
      'insansiz',
      'savunma',
      'roket',
      'füze',
      'fuze',
      'drone',
      'robot',
      'uzay',
      'nasa',
      'siber',
      'ai'
    ]
  },
  {
    slug: 'gundem',
    keywords: [
      'deprem',
      'yangın',
      'yangin',
      'iklim',
      'sel',
      'hava',
      'siyaset',
      'sağlık',
      'saglik',
      'meclis',
      'seçim',
      'secim',
      'bakan',
      'tbmm',
      'cumhurbaşkanı',
      'cumhurbaskan',
      'hastane',
      'korona'
    ]
  },
  {
    slug: 'dunya',
    keywords: [
      'uluslararası',
      'uluslararasi',
      'avrupa',
      'ukrayna',
      'trump',
      'rusya',
      'nato',
      'dünya',
      'dunya'
    ]
  }
];

const DEFAULT_SLUG = 'gundem';

const rssParser = new Parser({
  timeout: 25000,
  headers: {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (compatible; FetchAllNews/1.0)',
    Accept: 'application/rss+xml, application/xml, text/xml, */*'
  },
  customFields: {
    item: [
      ['content:encoded', 'contentEncoded'],
      ['media:content', 'mediaContent', { keepArray: true }],
      ['media:thumbnail', 'mediaThumbnail', { keepArray: true }]
    ]
  }
});

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function normalizeText(s) {
  if (s == null) return null;
  const t = String(s).trim();
  return t === '' ? null : t;
}

function stripHtml(html) {
  if (html == null) return '';
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function firstImgSrc(html) {
  if (!html) return null;
  const m = String(html).match(/<img[^>]+src=["']([^"']+)["']/i);
  return m ? m[1].trim() : null;
}

function okHttpUrl(u) {
  const s = u && String(u).trim();
  if (!s || !/^https?:\/\//i.test(s)) return null;
  return s;
}

function extractRssImage(item) {
  if (item.enclosure && item.enclosure.url) {
    const url = okHttpUrl(item.enclosure.url);
    const type = (item.enclosure.type || '').toLowerCase();
    if (
      url &&
      (type.startsWith('image/') ||
        /\.(jpe?g|png|gif|webp|bmp)(\?|#|$)/i.test(url))
    ) {
      return url;
    }
  }

  const mc = item.mediaContent || item['media:content'];
  const list = mc == null ? [] : Array.isArray(mc) ? mc : [mc];
  for (const node of list) {
    const url =
      typeof node === 'string'
        ? okHttpUrl(node)
        : okHttpUrl(node?.$?.url || node?.url);
    const medium = typeof node === 'object' ? node?.$?.medium : null;
    if (url && (!medium || medium === 'image')) return url;
  }

  const mt = item.mediaThumbnail || item['media:thumbnail'];
  const tlist = mt == null ? [] : Array.isArray(mt) ? mt : [mt];
  for (const node of tlist) {
    const url =
      typeof node === 'string'
        ? okHttpUrl(node)
        : okHttpUrl(node?.$?.url || node?.url);
    if (url) return url;
  }

  return null;
}

function buildEverythingUrl(q, page) {
  return (
    'https://newsapi.org/v2/everything?' +
    new URLSearchParams({
      q,
      language: 'tr',
      pageSize: String(NEWSAPI_PAGE_SIZE),
      page: String(page),
      sortBy: 'publishedAt',
      apiKey: API_KEY
    }).toString()
  );
}

function haystackFrom(title, description) {
  return [title || '', description || '']
    .join(' ')
    .toLocaleLowerCase('tr-TR');
}

function keywordMatches(haystack, kwRaw) {
  const k = String(kwRaw).toLocaleLowerCase('tr-TR').trim();
  if (k === 'ai') {
    const parts = haystack.split(/[\s,.;:!?'"()[\]{}«»“”]+/);
    return parts.some((w) => {
      const t = w.replace(/^[\-+]+|[\-+.]+$/g, '').toLocaleLowerCase('tr-TR');
      return t === 'ai';
    });
  }
  return haystack.includes(k);
}

function detectCategorySlug(title, description) {
  const h = haystackFrom(title, description);
  for (const rule of CATEGORY_RULES) {
    const kws = [...rule.keywords].sort((a, b) => b.length - a.length);
    for (const kw of kws) {
      if (keywordMatches(h, kw)) return rule.slug;
    }
  }
  return DEFAULT_SLUG;
}

async function slugForTitle(title) {
  const base = newsSlug(title) || 'haber';
  for (let n = 0; n < 5000; n += 1) {
    const candidate = n === 0 ? base : `${base}-${n}`;
    // eslint-disable-next-line no-await-in-loop
    const row = await db.get('SELECT id FROM news WHERE slug = ?', candidate);
    if (!row) return candidate;
  }
  return `${base}-x-${crypto.randomBytes(4).toString('hex')}`;
}

async function ensureCategories() {
  const map = {};
  for (const c of CATEGORY_ROWS) {
    let row = await db.get('SELECT id FROM categories WHERE slug = ?', c.slug);
    if (!row) {
      await db.run(
        `INSERT INTO categories (name, slug, color) VALUES (@name, @slug, @color)`,
        { '@name': c.name, '@slug': c.slug, '@color': c.color }
      );
      row = await db.get('SELECT id FROM categories WHERE slug = ?', c.slug);
    }
    map[c.slug] = row.id;
  }
  return map;
}

async function clearAllNews() {
  await db.run('DELETE FROM news');
}

function newsApiArticleToUniform(a) {
  return {
    title: normalizeText(a.title),
    description: normalizeText(a.description),
    content: normalizeText(a.content),
    urlToImage: normalizeText(a.urlToImage),
    publishedAt: normalizeText(a.publishedAt)
  };
}

function rssItemToUniform(item) {
  const title = normalizeText(item.title);
  if (!title) return null;

  const rawHtml =
    item.contentEncoded ||
    item['content:encoded'] ||
    item.content ||
    '';

  const snippet =
    normalizeText(item.contentSnippet) ||
    (stripHtml(rawHtml) ? stripHtml(rawHtml).slice(0, 600) : null);

  let content = normalizeText(rawHtml);
  if (!content) {
    content = snippet ? `<p>${snippet}</p>` : `<p>${title}</p>`;
  }

  const cover =
    normalizeText(extractRssImage(item)) ||
    normalizeText(firstImgSrc(rawHtml));

  let publishedAt = item.isoDate ? normalizeText(item.isoDate) : null;
  if (!publishedAt && item.pubDate) {
    const d = new Date(item.pubDate);
    if (!Number.isNaN(d.getTime())) publishedAt = d.toISOString();
  }

  return {
    title,
    description: snippet,
    content,
    urlToImage: cover,
    publishedAt
  };
}

async function insertArticleRow(categoryIds, article) {
  const title = normalizeText(article.title);
  const summary = normalizeText(article.description);
  let content = normalizeText(article.content);
  if (!content) content = summary || `<p>${title}</p>`;

  const cover_image = normalizeText(article.urlToImage);
  const published_at = normalizeText(article.publishedAt);

  const slug = await slugForTitle(title);
  const catSlug = detectCategorySlug(title, summary);
  const category_id = categoryIds[catSlug] || categoryIds[DEFAULT_SLUG];

  await db.run(
    `
      INSERT INTO news (
        title, slug, summary, content, cover_image,
        category_id, author_id, status, views, is_featured,
        published_at, updated_at
      ) VALUES (
        @title, @slug, @summary, @content, @cover_image,
        @category_id, NULL, 'published', 0, 0,
        COALESCE(@published_at, datetime('now')), datetime('now')
      )
    `,
    {
      '@title': title,
      '@slug': slug,
      '@summary': summary,
      '@content': content,
      '@cover_image': cover_image,
      '@category_id': category_id,
      '@published_at': published_at
    }
  );
}

async function fetchNewsApiBatch(seenTitles, unifiedList) {
  console.log(
    `[fetchAllNews] NewsAPI | pageSize=${NEWSAPI_PAGE_SIZE} sayfalar=[${NEWSAPI_PAGES.join(',')}]`
  );

  let reqIndex = 0;
  const totalReq = NEWSAPI_QUERIES.length * NEWSAPI_PAGES.length;

  for (let i = 0; i < NEWSAPI_QUERIES.length; i += 1) {
    const q = NEWSAPI_QUERIES[i];
    for (let p = 0; p < NEWSAPI_PAGES.length; p += 1) {
      const page = NEWSAPI_PAGES[p];
      const label = `NewsAPI q="${q}" page=${page}`;
      const url = buildEverythingUrl(q, page);

      // eslint-disable-next-line no-await-in-loop
      const { data } = await axios.get(url, {
        timeout: 45000,
        validateStatus: () => true
      });
      if (data.status !== 'ok' || !Array.isArray(data.articles)) {
        console.warn('[fetchAllNews]', label, '→ atlandı:', data.code || data.message || 'bilinmeyen');
      } else {
        let added = 0;
        for (const raw of data.articles) {
          const u = newsApiArticleToUniform(raw);
          if (!u.title) continue;
          if (seenTitles.has(u.title)) continue;
          seenTitles.add(u.title);
          unifiedList.push(u);
          added += 1;
        }
        console.log(`[fetchAllNews] ${label} | gelen:${data.articles.length} birleştirilen-yeni:+${added}`);
      }

      reqIndex += 1;
      if (reqIndex < totalReq) {
        // eslint-disable-next-line no-await-in-loop
        await delay(NEWS_API_DELAY_MS);
      }
    }
  }
}

async function fetchRssBatch(seenTitles, unifiedList) {
  let feedsOk = 0;

  for (let i = 0; i < RSS_URLS.length; i += 1) {
    const feedUrl = RSS_URLS[i];
    try {
      // eslint-disable-next-line no-await-in-loop
      const feed = await rssParser.parseURL(feedUrl);
      feedsOk += 1;
      let added = 0;
      const items = feed.items || [];
      for (const item of items) {
        const u = rssItemToUniform(item);
        if (!u) continue;
        if (seenTitles.has(u.title)) continue;
        seenTitles.add(u.title);
        unifiedList.push(u);
        added += 1;
      }
      console.log(`[fetchAllNews] RSS ${feedUrl} | öğe:${items.length} birleştirilen-yeni:+${added}`);
    } catch (e) {
      console.warn('[fetchAllNews] RSS hata:', feedUrl, '|', e.message || e);
    }

    // eslint-disable-next-line no-await-in-loop
    await delay(RSS_DELAY_MS);
  }

  console.log('[fetchAllNews] RSS tamam — başarılı feed:', feedsOk, '/', RSS_URLS.length);
}

async function main() {
  try {
    await db.init();

    console.log('[fetchAllNews] Mevcut haber kayıtları siliniyor…');
    await clearAllNews();
    console.log('[fetchAllNews] news tablosu temizlendi (yorum / etiket bağları CASCADE ile).');

    const categoryIds = await ensureCategories();

    const seenTitles = new Set();
    const unifiedList = [];

    await fetchNewsApiBatch(seenTitles, unifiedList);
    await fetchRssBatch(seenTitles, unifiedList);

    console.log(
      `[fetchAllNews] Birleşik benzersiz başlık: ${unifiedList.length} → veritabanına yazılıyor…`
    );

    let inserted = 0;
    for (const article of unifiedList) {
      if (!normalizeText(article.title)) continue;
      // eslint-disable-next-line no-await-in-loop
      await insertArticleRow(categoryIds, article);
      inserted += 1;
    }

    console.log(`[fetchAllNews] TAMAMLANDI — veritabanına eklenen toplam: ${inserted}`);

    if (inserted < 500) {
      console.warn(
        `[fetchAllNews] UYARI: Hedef ≥500 haber (${inserted} eklendi). ` +
          'NewsAPI ücretsiz kota/sayfa sınırı veya RSS hataları az sonuç vermiş olabilir. ' +
          'NEWSAPI_PAGE_SIZE=50 deneyin (sayfa 1+2 geçer) veya daha fazla kaynak ekleyin.'
      );
    }
  } catch (e) {
    console.error('[fetchAllNews] Hata:', e.message);
    process.exitCode = 1;
  } finally {
    await db.close().catch(() => {});
  }
}

main();
