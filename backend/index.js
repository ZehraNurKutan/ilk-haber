/**
 * Backend giriş noktası. `haberCek` (NewsData) server.js içinde db.init sonrası başlar.
 * Tüm haberleri silerek sıfırlamak için .env: CLEAR_NEWS_ON_BOOT=1 (tablo adı: news).
 *
 * Admin HTML statik yayın (ör. GET /admin/dashboard.html):
 * backend/src/app.js — app.use('/admin', …/news-portal/admin) ve tüm news-portal kökü.
 * Bu dosyada `app` yoktur; doğrudan express eklemeyin.
 *
 * Tekil haber (site içi detay): GET /api/haberler/:id — tanım `src/app.js` + `news.controller.detailLegacyById` (tablo `news`).
 */
require('./server');
