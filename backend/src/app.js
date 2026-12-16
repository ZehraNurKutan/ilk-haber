const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth.routes');
const newsRoutes = require('./routes/news.routes');
const categoriesRoutes = require('./routes/categories.routes');
const tagsRoutes = require('./routes/tags.routes');
const commentsRoutes = require('./routes/comments.routes');
const yorumlarRoutes = require('./routes/yorumlar.routes');
const uploadRoutes = require('./routes/upload.routes');
const adminRoutes = require('./routes/admin.routes');
const aiRoutes = require('./routes/ai.routes');
const ozetRouter = require('../routes/ozet');
const tobiRouter = require('../routes/tobi');
const contactRoutes = require('./routes/contact.routes');
const {
  errorHandler,
  notFound
} = require('./middleware/errorHandler');
const { authRequired } = require('./middleware/auth');
const { requireRoles } = require('./middleware/admin');
const adminController = require('./controllers/admin.controller');

const uploadsDir = path.join(__dirname, '..', 'uploads');

const app = express();

/* CORS: statik site (5502) ile API (3000) farklı origin; geliştirmede tüm origin’lere izin (yansıtma) */
const isProd = process.env.NODE_ENV === 'production';
const defaultDevOrigins = [
  'http://localhost:5502',
  'http://127.0.0.1:5502',
  'http://localhost:3000',
  'http://127.0.0.1:3000'
];
if (isProd) {
  const corsOrigin =
    process.env.CORS_ORIGIN || defaultDevOrigins.join(',');
  const originList = corsOrigin.includes(',')
    ? corsOrigin.split(',').map((s) => s.trim()).filter(Boolean)
    : [corsOrigin];
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || originList.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('CORS: origin not allowed'));
      },
      credentials: true
    })
  );
} else {
  app.use(cors({ origin: true, credentials: true }));
}
/* İlave: preflight ve basit istemciler için geniş erişim (Access-Control-Allow-Origin istek origin’ine yansır) */
app.options('*', cors({ origin: true, credentials: true }));
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'img-src': ["'self'", 'data:', 'https:', 'http:'],
        'script-src': ["'self'"]
      }
    }
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isProd ? 100 : 2000,
    standardHeaders: true,
    legacyHeaders: false
  })
);

app.use('/uploads', express.static(uploadsDir));

app.get('/health', (_req, res) => {
  res.status(200).json({ success: true, data: { ok: true } });
});

/** saha.db — GET /haber, GET /haber/:id, GET /api/haber/:id */
app.use(require('../routes/haberPublic'));

const newsController = require('./controllers/news.controller');
const db = require('./config/database');

/** GET /api/haberler — ?kategori & ?sayfa ile düz dizi uyumu veya klasik liste */
app.get('/api/haberler', (req, res, next) => {
  const legacyQs =
    Object.prototype.hasOwnProperty.call(req.query, 'kategori') ||
    Object.prototype.hasOwnProperty.call(req.query, 'sayfa');
  if (legacyQs) {
    return newsController.listPublishedLegacyFlat(req, res, next);
  }
  // eslint-disable-next-line no-console
  console.log(
    '[route /api/haberler] istek | DB haber listesi (published), query:',
    req.query
  );
  return newsController.listPublished(req, res, next);
});

/** Canlı / NewsAPI tanı diagnostik — tablo `news` (haberler değil) */
app.get('/api/haberler/canli', async (req, res, next) => {
  try {
    const countRow = await db.get(
      "SELECT COUNT(*) AS c FROM news WHERE status = 'published'"
    );
    const son3 = await db.all(
      `
      SELECT id, title, datetime(COALESCE(published_at, created_at)) AS tarih
      FROM news WHERE status = 'published'
      ORDER BY datetime(COALESCE(published_at, created_at)) DESC
      LIMIT 3
    `
    );
    const hasKey = !!(
      process.env.NEWS_API_KEY || process.env.NEWSAPI_KEY
    );
    res.status(200).json({
      success: true,
      data: {
        veritabanı: 'news',
        yayında_haber_sayısı: countRow.c,
        newsApi_key_tanımlı: hasKey,
        son_3_haber: son3,
        newsapi_çekme:
          'Proje kökünde: npm run fetch-news ekleyin veya backend klasöründe: npm run fetch-news',
        not:
          'NewsAPI ile doldurma fetchNews.js ile yapılır; uygulama listeleri /api/news veya /api/haberler üzerinden okur.'
      }
    });
  } catch (e) {
    next(e);
  }
});

/** Tekil yayın haberi — site içi detay (sayısal id) */
app.get('/api/haberler/:id(\\d+)', (req, res, next) =>
  newsController.detailLegacyById(req, res, next)
);

app.use('/api/auth', authRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/tags', tagsRoutes);
app.use('/api/comments', commentsRoutes);
app.use('/api/contact', contactRoutes);
/** Misafir yorum gönderimi (POST) + admin/editör moderasyonu */
app.use('/api/yorumlar', yorumlarRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/admin', adminRoutes);

/** Türkçe uyumlu kullanıcı listesi (şifresiz satırlar) — yalnız admin */
app.get(
  '/api/kullanicilar',
  authRequired,
  requireRoles('admin'),
  adminController.listUsers
);

app.delete(
  '/api/kullanicilar/:id',
  authRequired,
  requireRoles('admin'),
  adminController.deleteUser
);

app.use('/api/ai', aiRoutes);
app.use('/api', ozetRouter);
app.use('/api', tobiRouter);

/**
 * news-portal/admin — mutlak path /admin/* (login/dashboard/js)
 * Örn: http://localhost:3000/admin/dashboard.html
 * news-portal — kök HTML, detay, js/css (aynı origin'de API)
 * Kapatmak için: SERVE_NEWS_PORTAL=0
 */
const adminPortalDir = path.join(__dirname, '..', '..', 'news-portal', 'admin');
const newsPortalDir = path.join(__dirname, '..', '..', 'news-portal');
if (process.env.SERVE_NEWS_PORTAL !== '0') {
  if (fs.existsSync(adminPortalDir)) {
    app.use('/admin', express.static(adminPortalDir));
  }
  if (fs.existsSync(newsPortalDir)) {
    app.use(express.static(newsPortalDir));
  }
}

app.use(notFound);
app.use(errorHandler);

/*
 * Özet API yolları (Express routermount ile):
 * GET  /health
 * GET  /uploads/*
 * GET  /api/auth/*
 * GET  /api/haberler            — ?kategori&sayfa→ düz dizi; yoksa /api/news ile aynı
 * GET  /api/haberler/:id        — tekil yayında haber (yalnızca sayısal id, düz JSON / TR alanları)
 * GET  /api/haberler/canli      — DB sayısı + NewsAPI anahtarı tanımlı mı + son 3 haber
 * GET  /api/news                — yayında haber listesi (page, limit, category, search, tag)
 * GET  /api/news/featured      — öne çıkanlar
 * GET  /api/news/:slug         — haber detayı (slug)
 * GET  /api/news/admin/all     — admin tümü (JWT)
 * POST /api/news               — oluştur (JWT)
 * PUT  /api/news/:id           — güncelle (JWT)
 * DELETE /api/news/:id         — sil (JWT)
 * GET  /api/categories         — kategoriler
 * GET  /api/categories/:slug   — kategori detayı ve o kategorideki haberler (sayfalı)
 * GET|POST|PUT|DELETE /api/tags ...
 * GET|POST /api/comments ...
 * POST /api/upload ...
 * GET  /api/admin/...
 * POST /api/ai/...
 * POST /api/ozet      — Groq ile haber özeti (GROQ_API_KEY, openai/gpt-oss-120b)
 * POST /api/tobi       — Asistan Tobi (GROQ + son haber başlıkları)
 * Statik (SERVE_NEWS_PORTAL≠0 ve news-portal klasörü varsa):
 * GET  /admin/*        — yönetim paneli HTML
 * GET  /*              — news-portal kökü (index.html, detay.html, js, css)
 */

module.exports = app;
