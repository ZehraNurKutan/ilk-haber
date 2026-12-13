# İLKHABER — React Proje Yapısı

```
haber-sitesi/
├── public/
│   ├── index.html
│   ├── manifest.json          # PWA
│   ├── service-worker.js
│   ├── placeholder.jpg
│   ├── favicon.ico
│   ├── logo192.png
│   └── logo512.png
├── src/
│   ├── api/
│   │   ├── client.js          # fetch, token, API_ORIGIN
│   │   ├── news.js            # haber listesi, detay, kategori
│   │   ├── auth.js            # login, me
│   │   └── ai.js              # özet, tobi
│   ├── config/
│   │   └── constants.js       # tema, menü kategorileri, piyasa
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── hooks/
│   │   └── useHomeData.js
│   ├── components/
│   │   ├── layout/
│   │   │   ├── SiteLayout.jsx
│   │   │   ├── Header.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── TickerBar.jsx
│   │   │   └── MarketBar.jsx
│   │   ├── home/
│   │   │   ├── HeroSlider.jsx
│   │   │   ├── MidNewsGrid.jsx
│   │   │   └── CategorySection.jsx
│   │   ├── news/
│   │   │   ├── NewsCard.jsx
│   │   │   └── AiOzetButton.jsx
│   │   └── admin/
│   │       ├── AdminLayout.jsx
│   │       └── ProtectedRoute.jsx
│   ├── pages/
│   │   ├── HomePage.jsx
│   │   ├── HaberDetayPage.jsx
│   │   ├── KategoriPage.jsx
│   │   ├── HakkimizdaPage.jsx
│   │   ├── IletisimPage.jsx
│   │   └── admin/
│   │       ├── AdminLoginPage.jsx
│   │       └── AdminDashboardPage.jsx
│   ├── styles/
│   │   ├── variables.css
│   │   ├── base.css
│   │   ├── layout.css
│   │   ├── home.css
│   │   ├── admin.css
│   │   └── index.css
│   ├── utils/
│   │   └── format.js
│   ├── App.jsx
│   ├── index.js
│   └── serviceWorkerRegistration.js
├── .env
└── package.json
```
