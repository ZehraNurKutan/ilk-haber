/**
 * NewsAPI — /v2/everything; her anahtar kelime için page=1 ve page=2 (pageSize=100).
 * İstekler arası 500 ms gecikme (rate limit). Tekrarlar başlığa göre elenir.
 * Kullanım: node fetchNews.js
 * API anahtarı: NEWSAPI_KEY env veya dosyadaki varsayılan.
 */
const path = require('path');
const crypto = require('crypto');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const axios = require('axios');
const db = require('./src/config/database');
const { newsSlug } = require('./src/utils/slug');

/* .env içinde genelde NEWS_API_KEY; eski ad NEWSAPI_KEY — ikisi de kabul */
const API_KEY =
  process.env.NEWS_API_KEY ||
  process.env.NEWSAPI_KEY ||
  '58444f24367444aa90c516b00309e2a5';

/**
 * NewsAPI geliştirici hesabı: aynı `q` için en fazla 100 sonuç (sayfalama üst sınırı).
 * pageSize=100 ile page=2 → API reddeder. 68 istek ve 2 sayfa için varsayılan 50×2.
 * Ücretli planda: NEWSAPI_PAGE_SIZE=100 NEWSAPI_FETCH_PAGE2=1
 */
const PAGE_SIZE = Math.min(
  100,
  Math.max(1, Number(process.env.NEWSAPI_PAGE_SIZE) || 50)
);
const FETCH_PAGE2 =
  String(process.env.NEWSAPI_FETCH_PAGE2 || '').trim() === '1' ||
  PAGE_SIZE * 2 <= 100;

const REQUEST_GAP_MS = 500;

/** Her anahtar kelime için page=1 ve page=2 → 34 × 2 = 68 istek */
const KEYWORDS = [
  'türkiye',
  'istanbul',
  'ankara',
  'ekonomi',
  'borsa',
  'dolar',
  'faiz',
  'enflasyon',
  'spor',
  'futbol',
  'fenerbahçe',
  'galatasaray',
  'beşiktaş',
  'süper lig',
  'milli takım',
  'teknoloji',
  'yapay zeka',
  'savunma',
  'sağlık',
  'eğitim',
  'siyaset',
  'seçim',
  'cumhurbaşkanı',
  'meclis',
  'deprem',
  'iklim',
  'enerji',
  'nato',
  'rusya',
  'suriye',
  'iran',
  'abd',
  'avrupa',
  'çin'
];

const FETCH_PLANS = [];
for (const q of KEYWORDS) {
  FETCH_PLANS.push({ q, page: 1 });
  if (FETCH_PAGE2) FETCH_PLANS.push({ q, page: 2 });
}

function delay(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

function buildEverythingUrl(q, page) {
  return (
    'https://newsapi.org/v2/everything?' +
    new URLSearchParams({
      q,
      language: 'tr',
      pageSize: String(PAGE_SIZE),
      page: String(page),
      sortBy: 'publishedAt',
      apiKey: API_KEY
    }).toString()
  );
}

/** Veritabanı slug -> isim, renk (seed ile uyumlu) */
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
      'saha',
      'ai'
    ]
  },
  {
    slug: 'gundem',
    keywords: ['deprem', 'yangın', 'yangin', 'iklim', 'sel', 'hava']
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

function normalizeText(s) {
  if (s == null) return null;
  const t = String(s).trim();
  return t === '' ? null : t;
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

function haystackFrom(title, description) {
  return [title || '', description || '']
    .join(' ')
    .toLocaleLowerCase('tr-TR');
}

function keywordMatches(haystack, kwRaw) {
  const k = String(kwRaw).toLocaleLowerCase('tr-TR').trim();
  if (k === 'ai') {
    const parts = haystack.split(/[\s,.;:!?'"()[\]{}«»“”]+/);
    return parts.some(function (w) {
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

async function main() {
  try {
    await db.init();

    const keySrc = process.env.NEWS_API_KEY
      ? 'NEWS_API_KEY'
      : process.env.NEWSAPI_KEY
        ? 'NEWSAPI_KEY'
        : 'kod içi varsayılan (üretimde .env kullanın)';
    console.log('[fetchNews] API anahtarı kaynağı:', keySrc);

    console.log(
      `[fetchNews] pageSize=${PAGE_SIZE} | sayfa(lar): 1` +
        (FETCH_PAGE2 ? ', 2' : '') +
        ` | toplam istek: ${FETCH_PLANS.length}` +
        ` | page2=${FETCH_PAGE2 ? 'evet' : 'hayır (NEWSAPI_FETCH_PAGE2=1 ile açılır, ücretli plan gerekir: pageSize=100×2)'}`
    );

    const categoryIds = await ensureCategories();

    let apiArticleTotal = 0;
    let totalInserted = 0;
    let totalSkippedSeen = 0;
    let totalSkippedDb = 0;
    let totalEmptyTitle = 0;

    const seenTitles = new Set();

    for (let i = 0; i < FETCH_PLANS.length; i += 1) {
      const plan = FETCH_PLANS[i];
      const url = buildEverythingUrl(plan.q, plan.page);
      const label = `q="${plan.q}" page=${plan.page}`;

      let batchInserted = 0;
      let batchSkippedSeen = 0;
      let batchSkippedDb = 0;
      let batchEmpty = 0;

      // eslint-disable-next-line no-await-in-loop
      const { data } = await axios.get(url, {
        timeout: 45000,
        validateStatus: () => true
      });

      if (data.status !== 'ok' || !Array.isArray(data.articles)) {
        console.warn(
          '[fetchNews] İstek başarısız (atlanıyor):',
          label,
          '|',
          data.message || data.code || 'bilinmeyen'
        );
      } else {
        apiArticleTotal += data.articles.length;

        for (const article of data.articles) {
          const title = normalizeText(article.title);
          if (!title) {
            batchEmpty += 1;
            totalEmptyTitle += 1;
            continue;
          }
          if (seenTitles.has(title)) {
            batchSkippedSeen += 1;
            totalSkippedSeen += 1;
            continue;
          }
          seenTitles.add(title);

          // eslint-disable-next-line no-await-in-loop
          const dup = await db.get('SELECT id FROM news WHERE title = ?', title);
          if (dup) {
            batchSkippedDb += 1;
            totalSkippedDb += 1;
            continue;
          }

          // eslint-disable-next-line no-await-in-loop
          await insertArticleRow(categoryIds, article);
          batchInserted += 1;
          totalInserted += 1;
        }

        console.log(
          `[fetchNews] ${label} | API: ${data.articles.length} | totalResults: ${data.totalResults ?? '—'} | ` +
            `bu istekte DB'ye eklenen: ${batchInserted} | ` +
            `aynı başlık (bu çalıştırmada önce görüldü): ${batchSkippedSeen} | ` +
            `DB'de zaten vardı: ${batchSkippedDb} | boş başlık: ${batchEmpty}`
        );
      }

      if (i < FETCH_PLANS.length - 1) {
        // eslint-disable-next-line no-await-in-loop
        await delay(REQUEST_GAP_MS);
      }
    }

    console.log(
      '[fetchNews] Özet | API satır toplamı (tekrarlı):',
      apiArticleTotal,
      '| bu çalıştırmada benzersiz başlık:',
      seenTitles.size,
      '| DB’ye eklenen toplam:',
      totalInserted,
      '| çalıştırma içi tekrar başlık:',
      totalSkippedSeen,
      '| DB tekrarı:',
      totalSkippedDb,
      '| boş başlık:',
      totalEmptyTitle
    );
  } catch (e) {
    console.error('[fetchNews] Hata:', e.message);
    if (e.response)
      console.error('[fetchNews] Yanıt:', e.response.status, e.response.data);
    process.exitCode = 1;
  } finally {
    await db.close().catch(() => {});
  }
}

main();
