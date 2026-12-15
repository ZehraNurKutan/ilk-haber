(function () {
  'use strict';

  var api = window.newsApi;
  var categoriesList = [];

  /** @type {ReturnType<typeof normalizeArticle>[]} */
  var newsPool = [];

  /** @type {typeof newsPool} */
  var featuredPool = [];

  var currentSlide = 0;
  var slideTimer;
  var searchTimer;

  var loggedUrlDebug = {};

  /** Kapak / RSS görsel alanları */
  function pickImageRaw(row) {
    if (!row || typeof row !== 'object') return '';
    var keys = [
      'cover_image',
      'image_url',
      'image',
      'gorsel',
      'gorsel_url'
    ];
    for (var i = 0; i < keys.length; i++) {
      var raw = row[keys[i]];
      if (raw == null || String(raw).trim() === '') continue;
      return String(raw).trim();
    }
    return '';
  }

  function hasRealImage(n) {
    if (!n) return false;
    var raw = n.imageRaw || '';
    return /^https?:\/\//i.test(raw);
  }

  /** saha.db RSS kaynağından kategori tahmini (yalnızca yedek liste) */
  function inferCategorySlug(row) {
    var blob = [
      row.category_slug,
      row.category,
      row.source,
      row.source_name,
      row.title
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (/spor|futbol|basket|süper\s*lig|galatasaray|fenerbah|beşiktaş|besiktas/.test(blob)) {
      return 'spor';
    }
    if (/ekonomi|borsa|dolar|euro|altın|altin|faiz|enflasyon/.test(blob)) {
      return 'ekonomi';
    }
    if (/dünya|dunya|uluslararası|uluslararasi|abd|rusya|çin|cin/.test(blob)) {
      return 'dunya';
    }
    if (/teknoloji|yapay\s*zeka|bilim|dijital/.test(blob)) {
      return 'teknoloji';
    }
    if (/magazin|ünlü|unlu|sanat/.test(blob)) {
      return 'magazin';
    }
    return 'gundem';
  }

  function categoryMatchesArticle(n, slug) {
    var want = slugifyCatName(slug);
    if (!want || !n) return false;
    if (n.categorySlug && slugifyCatName(n.categorySlug) === want) return true;
    if (n.category && slugifyCatName(n.category) === want) return true;
    return false;
  }

  /** API satırından harici haber linki (original_url, url, link, href …) */
  function pickExternalUrl(row) {
    if (!row || typeof row !== 'object') return '';
    var keys = [
      'original_url',
      'url',
      'link',
      'href',
      'external_url',
      'source_url'
    ];
    for (var i = 0; i < keys.length; i++) {
      var raw = row[keys[i]];
      if (raw == null || String(raw).trim() === '') continue;
      var s = String(raw).trim();
      if (/^https?:\/\//i.test(s)) return s;
    }
    return '';
  }

  function normalizeArticle(row) {
    if (!row) return null;
    var externalUrl = pickExternalUrl(row);
    var imageRaw = pickImageRaw(row);
    var catSlug = row.category_slug || '';
    return {
      id: row.id,
      slug: row.slug,
      title: row.title || '',
      summary: row.summary || '',
      content: row.content,
      category:
        row.category_name ||
        (catSlug ? String(catSlug).replace(/-/g, ' ') : ''),
      categorySlug: catSlug,
      date: row.published_at || row.created_at,
      imageRaw: imageRaw,
      image: api.mediaUrl(imageRaw),
      author: row.author_username || '',
      sourceName: row.source_name || '',
      externalUrl: externalUrl,
      isFeatured: !!row.is_featured
    };
  }

  function formatNewsDate(raw) {
    if (!raw) return '—';
    var d = new Date(raw);
    return isNaN(d.getTime())
      ? String(raw)
      : d.toLocaleString('tr-TR', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
  }

  function haberDetayHref(id) {
    return (
      'haber-detay.html?id=' + encodeURIComponent(String(id).trim())
    );
  }

  function readMoreHref(n) {
    if (!n) return 'index.html';
    var idStr =
      n.id != null && String(n.id).trim() !== '' ? String(n.id).trim() : '';
    if (idStr !== '') return haberDetayHref(idStr);
    var s = String(n.slug || '').trim();
    if (s !== '') return 'detay.html?slug=' + encodeURIComponent(s);
    return 'index.html';
  }

  /** Site içi detay — haber-detay.html?id= */
  function articleOpenUrl(n) {
    return readMoreHref(n);
  }

  function linkTargetFor(href) {
    var h = String(href || '');
    if (/^https?:\/\//i.test(h)) return '_blank';
    return '_self';
  }

  function linkRelFor(href) {
    return linkTargetFor(href) === '_blank' ? ' rel="noopener noreferrer"' : '';
  }

  function cardLinkOpen(n, extraClass) {
    var href = articleOpenUrl(n);
    var cls = 'news-card-link' + (extraClass ? ' ' + extraClass : '');
    var target = linkTargetFor(href);
    return (
      '<a class="' +
      cls +
      '" href="' +
      escapeAttr(href) +
      '" target="' +
      target +
      '"' +
      linkRelFor(href) +
      '>'
    );
  }

  function normalizeSahaRow(row) {
    if (!row) return null;
    var imageRaw = pickImageRaw(row);
    var catSlug = row.category_slug || inferCategorySlug(row);
    return {
      id: row.id,
      slug: row.slug || 'haber-' + row.id,
      title: row.title || '',
      summary: row.summary || '',
      content: row.content,
      category: String(catSlug).replace(/-/g, ' '),
      categorySlug: catSlug,
      date: row.date || row.published_at || row.created_at,
      imageRaw: imageRaw,
      image: api.mediaUrl(imageRaw),
      author: '',
      sourceName: row.source || row.source_name || '',
      externalUrl: pickExternalUrl(row) || row.link || '',
      isFeatured: false
    };
  }

  async function fetchSahaNewsList(limit, category) {
    var url =
      api.API_ORIGIN + '/haber?limit=' + encodeURIComponent(String(limit || 120));
    if (category) {
      url += '&category=' + encodeURIComponent(String(category));
    }
    var res = await fetch(url, { headers: { Accept: 'application/json' } });
    var json = await res.json().catch(function () {
      return {};
    });
    if (!res.ok) {
      throw new Error((json && json.message) || 'HTTP ' + res.status);
    }
    var rows = json.data || json.items || [];
    return rows.map(normalizeSahaRow).filter(Boolean);
  }

  function cardLinkClose() {
    return '</a>';
  }

  function openNewsBySlug(slug) {
    if (!slug) return;
    var found = newsPool.find(function (x) {
      return x.slug === slug;
    });
    if (found && found.id != null) {
      window.location.href = haberDetayHref(found.id);
      return;
    }
    window.location.href =
      'detay.html?slug=' + encodeURIComponent(slug);
  }

  var baselineFirstNewsId = null;

  function startNewNewsPoll() {
    baselineFirstNewsId =
      newsPool[0] && newsPool[0].id != null ? newsPool[0].id : null;
    setInterval(function () {
      api
        .newsList({ page: 1, limit: 1 })
        .then(function (d) {
          var items = d.items || [];
          var first = items[0];
          if (!first || baselineFirstNewsId === null) return;
          if (first.id !== baselineFirstNewsId) {
            var bar = document.getElementById('new-news-strip');
            if (bar) bar.hidden = false;
          }
        })
        .catch(function () {});
    }, 5 * 60 * 1000);
  }

  var financeData = {
    bist: { val: '11.248', perc: '%0,42', up: true },
    dolar: { val: '45,24', perc: '%0,12', up: true },
    altin: { val: '6.897', perc: '%1,20', up: true },
    euro: { val: '53,38', perc: '%0,05', up: false },
    gumus: { val: '118,2', perc: '%0,30', up: true },
    bitcoin: { val: '81.039', perc: '%2,10', up: true }
  };

  function slugifyCatName(name) {
    return String(name || '')
      .toLowerCase()
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/[\s\W-]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(u) {
    return String(u || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;');
  }

  /** Haber kartı görseli — boş URL yerine placeholder, hata da placeholder */
  function newsImgHtml(url, opts) {
    opts = opts || {};
    var ph = (api && api.PLACEHOLDER_IMAGE) || 'placeholder.jpg';
    var src = url && String(url).trim() ? String(url).trim() : ph;
    var onErr =
      api && api.imgOnErrorAttr
        ? api.imgOnErrorAttr()
        : ' onerror="this.onerror=null;this.src=\'' +
          String(ph).replace(/'/g, "\\'") +
          '\'"';
    return (
      '<img src="' +
      escapeAttr(src) +
      '" alt=""' +
      (opts.lazy ? ' loading="lazy"' : '') +
      ' referrerpolicy="no-referrer"' +
      onErr +
      (opts.className ? ' class="' + escapeAttr(opts.className) + '"' : '') +
      '>'
    );
  }

  function stripTags(html) {
    if (!html) return '';
    return String(html)
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function plainTextForAi(n) {
    var parts = [(n.summary || '').trim(), stripTags(n.content || '')].filter(
      Boolean
    );
    var t = parts.join('\n\n');
    return t.length > 12000 ? t.slice(0, 12000) : t;
  }

  function aiOzetUiHtml(n) {
    return (
      '<div class="ai-ozet-wrap">' +
      '<button type="button" class="ai-btn" onclick="event.stopPropagation(); aiOzet(this)" ' +
      'data-baslik="' +
      escapeAttr(n.title) +
      '"' +
      (n.id != null && String(n.id).trim() !== ''
        ? ' data-haber-id="' + escapeAttr(String(n.id)) + '"'
        : '') +
      ' data-icerik="' +
      escapeAttr(plainTextForAi(n).slice(0, 1800)) +
      '"><span class="ai-btn__inner"><span class="ai-btn__mark" aria-hidden="true"></span><span class="ai-btn__txt">AI Özet</span></span></button>' +
      '<div class="ai-kutu" aria-live="polite"></div></div>'
    );
  }

  function splitHeadline(title) {
    var t = String(title || '').trim();
    var dot = t.indexOf('.');
    if (dot > 20 && dot < t.length - 15) {
      return { main: t.slice(0, dot + 1).trim(), sub: t.slice(dot + 1).trim() };
    }
    var mid = Math.floor(t.length * 0.45);
    var sp = t.lastIndexOf(' ', mid);
    if (sp > 12) {
      return { main: t.slice(0, sp).trim(), sub: t.slice(sp + 1).trim() };
    }
    return { main: t, sub: '' };
  }

  function goDetail(slug) {
    openNewsBySlug(slug);
  }

  function newsForCategorySlug(slug) {
    return newsPool
      .filter(function (n) {
        return categoryMatchesArticle(n, slug);
      })
      .slice(0, 15);
  }

  async function fetchNewsForCategory(slug, limit) {
    var max = limit || 15;
    try {
      var data = await api.newsList({ category: slug, limit: max });
      var items = (data.items || []).map(normalizeArticle).filter(Boolean);
      if (items.length) return items;
    } catch (e) {
      console.warn('[home] kategori API', slug, e);
    }
    try {
      var sahaItems = await fetchSahaNewsList(max, slug);
      if (sahaItems.length) return sahaItems;
    } catch (e2) {
      console.warn('[home] saha kategori', slug, e2);
    }
    return newsForCategorySlug(slug);
  }

  async function loadHomeNews() {
    var items = [];
    try {
      var listData = await api.newsList({ page: 1, limit: 120 });
      items = (listData.items || []).map(normalizeArticle).filter(Boolean);
      if (typeof console !== 'undefined') {
        console.log('[home] /api/news öğe sayısı:', items.length);
      }
    } catch (e) {
      console.warn('[home] /api/news yüklenemedi', e);
    }

    if (items.length < 12) {
      try {
        var sahaItems = await fetchSahaNewsList(120);
        var seen = {};
        items.forEach(function (n) {
          if (n.slug) seen[n.slug] = 1;
        });
        sahaItems.forEach(function (n) {
          if (!n || !n.slug || seen[n.slug]) return;
          seen[n.slug] = 1;
          items.push(n);
        });
        if (typeof console !== 'undefined') {
          console.log('[home] saha yedek ile toplam:', items.length);
        }
      } catch (e2) {
        console.warn('[home] /haber yedek de başarısız', e2);
      }
    }

    return items;
  }

  async function fetchSearch(term) {
    if (!term) return [];
    var data = await api.newsList({ search: term, limit: 8 });
    var raw = data.items || data || [];
    return raw.map(normalizeArticle).filter(Boolean);
  }

  async function bootstrap() {
    var items = await loadHomeNews();

    try {
      categoriesList = await api.categories();
    } catch (e) {
      console.warn('[home] Kategoriler yüklenemedi', e);
      categoriesList = [];
    }

    newsPool = items;

    featuredPool = newsPool.filter(function (n) {
      return n.isFeatured && hasRealImage(n);
    });
    if (featuredPool.length < 3) {
      featuredPool = newsPool.filter(hasRealImage).slice(0, 6);
    }
    if (featuredPool.length < 3) {
      featuredPool = newsPool.slice(0, 6);
    }

    renderNav();
    renderFooterCategoryLinks();
    renderTicker();
    renderFinance();
    renderHeaderGold();
    renderHero();
    renderMidGrid();
    await renderCategorySectionsDynamic();
    setupAuthorsFromNews();
    setupSearchLive();
    setupNav();
    setupSearchPanelToggle();
    setInterval(tickCountdown, 1000);
    tickCountdown();
    startNewNewsPoll();
    var refreshStrip = document.getElementById('new-news-refresh');
    refreshStrip?.addEventListener('click', function () {
      window.location.reload();
    });
    if (api.ensureNewsLinksNewTab) api.ensureNewsLinksNewTab(document);
    if (api.patchInternalNewsLinks) api.patchInternalNewsLinks(document);
  }

  /** Üst şerit menü — sabit öğeler + API kategorileri (Teknoloji vb.) */
  function renderNav() {
    var nav = document.getElementById('main-nav');
    if (!nav) return;

    var fixed = [
      ['SON DAKİKA', 'son-dakika'],
      ['GÜNDEM', 'gundem'],
      ['EKONOMİ', 'ekonomi'],
      ['DÜNYA', 'dunya'],
      ['SPOR', 'spor'],
      ['RESMİ İLAN', 'resmi-ilan']
    ];

    var parts = [];
    fixed.forEach(function (pair) {
      parts.push(
        '<a href="#" class="nav-btn" data-category="' +
          escapeHtml(pair[1]) +
          '">' +
          escapeHtml(pair[0]) +
          '</a>'
      );
    });

    var slugSeen = { gundem: 1, ekonomi: 1, dunya: 1, spor: 1 };
    categoriesList.forEach(function (c) {
      var slug = c.slug || slugifyCatName(c.name);
      if (slugSeen[slug]) return;
      slugSeen[slug] = 1;
      var label = (c.name || slug).toUpperCase();
      parts.push(
        '<a href="#" class="nav-btn" data-category="' +
          escapeHtml(slug) +
          '">' +
          escapeHtml(label) +
          '</a>'
      );
    });

    parts.push(
      '<a href="#" class="nav-btn nav-btn-live" data-category="canli">' +
        '<span class="nav-live-dot" aria-hidden="true"></span>CANLI YAYIN</a>'
    );
    parts.push(
      '<a href="admin/login.html" class="nav-btn nav-admin">Admin</a>'
    );

    nav.innerHTML = parts.join('');
    nav.querySelector('.nav-btn[data-category="gundem"]')?.classList.add('active');

    document.getElementById('main-logo')?.addEventListener('click', function (e) {
      e.preventDefault();
      resetHomeView(nav);
    });
  }

  function renderHeaderGold() {
    var el = document.getElementById('header-gold-pill');
    if (!el) return;
    var v = financeData.altin;
    el.innerHTML =
      'ALTIN <strong>' +
      escapeHtml(v.val) +
      '</strong> ' +
      (v.up ? '<span style="color:#90EE90">▲</span>' : '<span style="color:#FFB4B4">▼</span>');
  }

  function renderFooterCategoryLinks() {
    var host = document.getElementById('footer-categories-links');
    if (!host) return;
    if (!categoriesList.length) {
      host.innerHTML =
        '<span style="color:#888;font-size:13px;">API’den kategori yüklenemedi.</span>';
      return;
    }
    host.innerHTML = categoriesList
      .map(function (c) {
        var slug = c.slug || slugifyCatName(c.name);
        return (
          '<a href="#" data-footer-cat="' +
          escapeAttr(slug) +
          '">' +
          escapeHtml(c.name || slug) +
          '</a>'
        );
      })
      .join('');
    host.querySelectorAll('[data-footer-cat]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        scrollToCat(a.getAttribute('data-footer-cat'), e);
      });
    });
  }

  function resetHomeView(nav) {
    document.querySelectorAll('.ah-main-nav .nav-btn').forEach(function (b) {
      b.classList.remove('active');
    });
    nav?.querySelector('.nav-btn[data-category="gundem"]')?.classList.add('active');
    var heroZone = document.getElementById('hero-zone');
    var mid = document.getElementById('mid-grid-wrap');
    var authorsSec = document.getElementById('authors-section');
    var catWrap = document.getElementById('category-sections');
    if (heroZone) heroZone.style.display = '';
    if (mid) mid.style.display = '';
    if (authorsSec) {
      var asc = document.getElementById('authors-scroller');
      authorsSec.style.display =
        asc && asc.querySelector('.ah-author-card') ? 'block' : 'none';
    }
    if (catWrap)
      Array.from(catWrap.children).forEach(function (c) {
        c.style.display = '';
      });
    document.getElementById('sondakika-view')?.remove();
    categoryViewToken++;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  var cdSecs = 2 * 3600 + 12 * 60 + 32;

  function tickCountdown() {
    var el = document.getElementById('countdown');
    if (!el) return;
    if (cdSecs <= 0) cdSecs = 24 * 3600;
    cdSecs--;
    var h = String(Math.floor(cdSecs / 3600)).padStart(2, '0');
    var m = String(Math.floor((cdSecs % 3600) / 60)).padStart(2, '0');
    var s = String(cdSecs % 60).padStart(2, '0');
    el.textContent = h + ':' + m + ':' + s;
  }

  function renderFinance() {
    var el = document.getElementById('market-strip');
    if (!el) return;
    var labels = {
      bist: 'BIST',
      dolar: 'DOLAR',
      altin: 'ALTIN',
      euro: 'EURO',
      gumus: 'GÜMÜŞ',
      bitcoin: 'BITCOIN'
    };
    el.innerHTML = Object.entries(financeData)
      .map(function (entry) {
        var k = entry[0],
          v = entry[1];
        return (
          '<div class="market-box">' +
          '<span>' +
          labels[k] +
          '</span>' +
          '<strong>' +
          v.val +
          '</strong>' +
          '<em class="' +
          (v.up ? 'up' : 'down') +
          '">' +
          v.perc +
          (v.up ? ' ▲' : ' ▼') +
          '</em>' +
          '</div>'
        );
      })
      .join('');
  }

  function renderTicker() {
    var wrap = document.getElementById('ticker-marquee');
    if (!wrap) return;
    var src = featuredPool.concat(newsPool);
    var list = [];
    var seen = {};
    src.forEach(function (n) {
      if (list.length >= 28) return;
      if (!seen[n.slug]) {
        seen[n.slug] = 1;
        list.push(n);
      }
    });
    if (!list.length) {
      wrap.innerHTML = '<span class="ticker-item">Henüz haber yok</span>';
      return;
    }
    var chunk = list
      .map(function (n) {
        return (
          cardLinkOpen(n, 'ticker-item') +
          escapeHtml(n.title) +
          cardLinkClose()
        );
      })
      .join('');
    wrap.innerHTML = chunk + chunk;
  }

  function slideGoTo(idx) {
    var slides = document.querySelectorAll('.ah-slider-shell .slide');
    var dots = document.querySelectorAll('.ah-slider-dots .h-dot');
    if (!slides.length) return;
    slides[currentSlide].classList.remove('active');
    if (dots[currentSlide]) dots[currentSlide].classList.remove('active');
    currentSlide = (idx + slides.length) % slides.length;
    slides[currentSlide].classList.add('active');
    dots.forEach(function (d, i) {
      var on = i === currentSlide;
      d.classList.toggle('active', on);
      d.textContent = on ? String(i + 1) : '';
    });
  }

  window.prevSlide = function () {
    slideGoTo(currentSlide - 1);
  };
  window.nextSlide = function () {
    slideGoTo(currentSlide + 1);
  };
  window.goToSlide = slideGoTo;

  function bindSliderNav() {
    var wrap = document.querySelector('.ah-slider-shell');
    if (!wrap) return;
    wrap.onmouseenter = function () {
      clearInterval(slideTimer);
    };
    wrap.onmouseleave = startSlider;
  }

  function startSlider() {
    clearInterval(slideTimer);
    slideTimer = setInterval(function () {
      slideGoTo(currentSlide + 1);
    }, 5500);
  }

  function renderHero() {
    var slider = document.getElementById('hero-slider');
    var dots = document.getElementById('hero-dots');
    var rail = document.getElementById('hero-rail');
    currentSlide = 0;

    var heroCandidates = featuredPool
      .concat(newsPool.filter(hasRealImage))
      .concat(newsPool)
      .filter(function (item, idx, arr) {
        return (
          arr.findIndex(function (t) {
            return t.slug === item.slug;
          }) === idx
        );
      });
    var heroNews = heroCandidates.slice(0, 5);

    var heroSlugs = {};
    heroNews.forEach(function (n) {
      heroSlugs[n.slug] = 1;
    });
    var sideNews = newsPool.filter(function (n) {
      return !heroSlugs[n.slug];
    });
    sideNews = sideNews.slice(0, 4);

    if (!slider || !rail) return;

    if (!heroNews.length) {
      slider.innerHTML =
        '<div class="slide active"><img src="" alt="" style="opacity:0"><div class="slide-body"><h2>Haber bekleniyor</h2><p>API: http://localhost:3000</p></div></div>';
      dots.innerHTML = '';
      rail.innerHTML = '';
      return;
    }

    slider.innerHTML = heroNews
      .map(function (n, i) {
        var sp = splitHeadline(n.title);
        return (
          '<article class="slide ' +
          (i === 0 ? 'active' : '') +
          '" data-index="' +
          i +
          '">' +
          cardLinkOpen(n, 'slide-card-link') +
          newsImgHtml(n.image) +
          '<div class="slide-body">' +
          '<div class="slide-kicker">' +
          escapeHtml(n.category || 'Haber') +
          '</div>' +
          '<h2 class="slide-title-main">' +
          escapeHtml(sp.main) +
          '</h2>' +
          (sp.sub
            ? '<p class="slide-title-accent">' + escapeHtml(sp.sub) + '</p>'
            : '') +
          '<div class="slide-extras">' +
          '<span class="slide-src">' +
          escapeHtml(n.sourceName || '—') +
          '</span>' +
          '<time class="slide-time">' +
          escapeHtml(formatNewsDate(n.date)) +
          '</time>' +
          '<span class="slide-read-more ah-read-more">Devamını Oku</span>' +
          '</div>' +
          '</div>' +
          cardLinkClose() +
          aiOzetUiHtml(n) +
          '</article>'
        );
      })
      .join('');

    if (dots) {
      dots.innerHTML = heroNews
        .map(function (_, i) {
          return (
            '<button type="button" class="h-dot ' +
            (i === 0 ? 'active' : '') +
            '" aria-label="Slayt ' +
            (i + 1) +
            '">' +
            (i === 0 ? '1' : '') +
            '</button>'
          );
        })
        .join('');
      dots.querySelectorAll('.h-dot').forEach(function (d, i) {
        d.addEventListener('click', function () {
          slideGoTo(i);
        });
      });
    }

    rail.innerHTML = sideNews.length
      ? sideNews
          .map(function (n) {
            return (
              '<article class="ah-rail-card">' +
              cardLinkOpen(n) +
              '<div class="ah-rail-card-img">' +
              newsImgHtml(n.image, { lazy: true }) +
              '</div>' +
              '<div class="ah-rail-card-title">' +
              escapeHtml(n.title) +
              '</div>' +
              '<div class="ah-rail-meta">' +
              escapeHtml(n.sourceName || '') +
              ' · ' +
              escapeHtml(formatNewsDate(n.date)) +
              '</div>' +
              cardLinkClose() +
              aiOzetUiHtml(n) +
              '</article>'
            );
          })
          .join('')
      : '';

    slideGoTo(0);
    bindSliderNav();
    startSlider();
  }

  function renderMidGrid() {
    var el = document.getElementById('mid-grid');
    if (!el) return;
    var items = newsPool.slice(5, 13);
    if (!items.length) {
      el.innerHTML = '';
      return;
    }
    el.innerHTML = items
      .map(function (n, i) {
        return (
          '<article class="card-a ah-feed-card">' +
          cardLinkOpen(n) +
          '<div class="img">' + newsImgHtml(n.image, { lazy: true }) + '</div>' +
          '<div class="ah-card-meta-top">' +
          '<span class="ah-cat-tag">' +
          escapeHtml(n.category || '') +
          '</span>' +
          '</div>' +
          '<div class="cap ' +
          (i === 1 ? 'red' : '') +
          '">' +
          escapeHtml(n.title) +
          '</div>' +
          '<div class="ah-card-meta-row">' +
          '<span class="ah-src-name">' +
          escapeHtml(n.sourceName || '—') +
          '</span>' +
          '<time class="ah-card-time">' +
          escapeHtml(formatNewsDate(n.date)) +
          '</time>' +
          '</div>' +
          '<span class="ah-read-more-btn">Devamını Oku</span>' +
          cardLinkClose() +
          aiOzetUiHtml(n) +
          '</article>'
        );
      })
      .join('');
  }

  async function renderCategorySectionsDynamic() {
    var container = document.getElementById('category-sections');
    if (!container) return;
    container.innerHTML =
      '<p class="text-muted px-3">Kategori bölümleri yükleniyor…</p>';
    var html = '';

    var sectionCats = categoriesList.slice();
    var seenSlug = {};
    sectionCats.forEach(function (c) {
      seenSlug[c.slug || slugifyCatName(c.name)] = 1;
    });
    if (!seenSlug.spor) sectionCats.push({ name: 'Spor', slug: 'spor' });

    for (var ci = 0; ci < sectionCats.length; ci++) {
      var catObj = sectionCats[ci];
      var slug =
        typeof catObj.slug === 'string' ? catObj.slug : slugifyCatName(catObj.name);
      var displayName = (catObj.name || slug).toUpperCase();
      // eslint-disable-next-line no-await-in-loop
      var items = await fetchNewsForCategory(slug);
      if (!items.length) continue;

      var a0 = items[0];
      var sub4 = items.slice(1, 5);
      var row4 = items.slice(5, 9);

      html +=
        '<section class="section-wrap" data-category="' +
        escapeHtml(slug) +
        '" id="sec-' +
        escapeHtml(slug) +
        '">' +
        '<header class="sec-head">' +
        '<h2>' +
        escapeHtml(displayName) +
        '</h2>' +
        '<span class="ah-bars-anim sec-bars" aria-hidden="true">' +
        '<i></i><i></i><i></i><i></i>' +
        '</span>' +
        '<span class="sec-line-grow"></span>' +
        '<a href="kategori.html?kategori=' +
        encodeURIComponent(slug) +
        '" class="sec-more" target="_blank" rel="noopener noreferrer">Daha Fazlası &gt;</a>' +
        '</header>' +
        '<div class="cat-block-layout">' +
        '<div class="cat-block-top">' +
        '<article class="cat-hero-big">' +
        cardLinkOpen(a0) +
        newsImgHtml(a0.image, { lazy: true }) +
        '<div class="cat-hero-cap">' +
        escapeHtml(a0.title) +
        '</div>' +
        cardLinkClose() +
        aiOzetUiHtml(a0) +
        '</article>' +
        '<div class="cat-subgrid-2x2">' +
        sub4
          .map(function (n) {
            return (
              '<article class="cat-mini-card">' +
              cardLinkOpen(n) +
              '<div class="cat-mini-img">' +
              newsImgHtml(n.image, { lazy: true }) +
              '</div>' +
              '<div class="cat-mini-title">' +
              escapeHtml(n.title) +
              '</div>' +
              cardLinkClose() +
              aiOzetUiHtml(n) +
              '</article>'
            );
          })
          .join('') +
        '</div></div>' +
        '<div class="cat-block-bottom">' +
        row4
          .map(function (n) {
            return (
              '<article class="cat-row-card">' +
              cardLinkOpen(n) +
              '<div class="cat-row-img">' +
              newsImgHtml(n.image, { lazy: true }) +
              '</div>' +
              '<div class="cat-row-title">' +
              escapeHtml(n.title) +
              '</div>' +
              cardLinkClose() +
              aiOzetUiHtml(n) +
              '</article>'
            );
          })
          .join('') +
        '</div></div></section>';
    }

    container.innerHTML =
      html ||
      '<p class="text-muted px-3">Kategori bölümü için yeterli içerik yok (en az 9 haber / kategori).</p>';

  }

  function setupAuthorsFromNews() {
    var sc = document.getElementById('authors-scroller');
    var sec = document.getElementById('authors-section');
    if (!sc || !sec) return;

    var map = {};
    newsPool.forEach(function (n) {
      var a = (n.author || '').trim();
      if (!a || map[a]) return;
      map[a] = n;
    });
    var names = Object.keys(map).slice(0, 14);
    if (!names.length) {
      sec.style.display = 'none';
      return;
    }
    sec.style.display = 'block';
    sc.innerHTML = names
      .map(function (name) {
        var n = map[name];
        var av =
          'https://ui-avatars.com/api/?name=' +
          encodeURIComponent(name) +
          '&background=cc0000&color=fff&size=128&rounded=true';
        return (
          '<article class="ah-author-card">' +
          cardLinkOpen(n) +
          '<div class="ah-author-photo"><img src="' +
          escapeAttr(av) +
          '" alt=""></div>' +
          '<div><div class="ah-author-name">' +
          escapeHtml(name) +
          '</div>' +
          '<div class="ah-author-headline">' +
          escapeHtml(n.title) +
          '</div></div>' +
          cardLinkClose() +
          aiOzetUiHtml(n) +
          '</article>'
        );
      })
      .join('');
  }

  function setupSearchPanelToggle() {
    var trigger = document.getElementById('search-trigger');
    var panel = document.getElementById('search-panel');
    var closeBtn = document.getElementById('search-close');
    var input = document.getElementById('pill-search-input');

    trigger?.addEventListener('click', function () {
      var hidden = panel.hasAttribute('hidden');
      if (hidden) panel.removeAttribute('hidden');
      else panel.setAttribute('hidden', '');
      if (hidden) setTimeout(function () { input?.focus(); }, 50);
    });
    closeBtn?.addEventListener('click', function () {
      panel?.setAttribute('hidden', '');
      document.getElementById('search-dropdown')?.classList.remove('open');
      if (input) input.value = '';
    });
  }

  function setupSearchLive() {
    var input = document.getElementById('pill-search-input');
    var dd = document.getElementById('search-dropdown');
    if (!input || !dd) return;

    function runLocal(term) {
      var m = newsPool
        .filter(function (n) {
          return n.title.toLowerCase().includes(term);
        })
        .slice(0, 8);
      return Promise.resolve(m);
    }

    function renderResults(matches) {
      if (!matches.length) {
        dd.innerHTML = '<div class="search-empty">Sonuç bulunamadı</div>';
        return;
      }
      dd.innerHTML = matches
        .map(function (n) {
          return (
            cardLinkOpen(n, 'search-res') +
            newsImgHtml(n.image) +
            '<div><small>' +
            escapeHtml(n.category) +
            '</small><span>' +
            escapeHtml(n.title) +
            '</span></div>' +
            cardLinkClose()
          );
        })
        .join('');
    }

    input.addEventListener('input', function () {
      var term = input.value.toLowerCase().trim();
      if (!term) {
        dd.classList.remove('open');
        return;
      }
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        dd.classList.add('open');
        runLocal(term).then(function (local) {
          if (local.length) {
            renderResults(local);
            return;
          }
          fetchSearch(term)
            .then(renderResults)
            .catch(function () {
              dd.innerHTML = '<div class="search-empty">Arama başarısız</div>';
            });
        });
      }, 220);
    });

    input.addEventListener('focus', function () {
      var term = input.value.toLowerCase().trim();
      if (term) input.dispatchEvent(new Event('input'));
    });
  }

  function closeSearchPill() {
    var inp = document.getElementById('pill-search-input');
    var dropdown = document.getElementById('search-dropdown');
    if (dropdown) dropdown.classList.remove('open');
    if (inp) inp.value = '';
    document.getElementById('search-panel')?.setAttribute('hidden', '');
  }

  window.closeSearchPill = closeSearchPill;

  function setupNav() {
    var menuBtn = document.getElementById('hamburger');
    var header = document.querySelector('.ah-header');
    var nav = document.getElementById('main-nav');

    window.menuToggle = function menuToggle() {
      if (!header) return;
      var open = header.classList.toggle('nav-open');
      if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (nav) {
        nav.classList.toggle('kapali', !open);
        nav.classList.toggle('acik', open);
      }
    };

    if (window.innerWidth <= 768 && nav && header && !header.classList.contains('nav-open')) {
      nav.classList.add('kapali');
      nav.classList.remove('acik');
    }

    window.addEventListener('resize', function () {
      if (window.innerWidth > 768) {
        var h = document.querySelector('.ah-header');
        var n = document.getElementById('main-nav');
        var b = document.getElementById('hamburger');
        if (h) h.classList.remove('nav-open');
        if (n) {
          n.classList.remove('kapali', 'acik');
        }
        if (b) b.setAttribute('aria-expanded', 'false');
      } else if (nav && header && !header.classList.contains('nav-open')) {
        nav.classList.add('kapali');
        nav.classList.remove('acik');
      }
    });

    document.getElementById('main-nav')?.addEventListener('click', function (e) {
      var btn = e.target.closest('.nav-btn');
      if (!btn || btn.classList.contains('nav-admin')) return;
      e.preventDefault();
      var cat = btn.getAttribute('data-category');

      document.querySelectorAll('.ah-main-nav .nav-btn').forEach(function (b) {
        b.classList.remove('active');
      });
      btn.classList.add('active');

      var nav = document.getElementById('main-nav');
      var heroZone = document.getElementById('hero-zone');
      var mid = document.getElementById('mid-grid-wrap');
      var authorsSec = document.getElementById('authors-section');
      var catWrap = document.getElementById('category-sections');

      if (cat === 'gundem') {
        resetHomeView(nav);
        return;
      }

      if (cat === 'resmi-ilan') {
        window.open('https://www.google.com/search?q=resmi+ilan', '_blank');
        return;
      }
      if (cat === 'canli') {
        alert('Canlı yayın bağlantısı örnek arayüzdür.');
        return;
      }

      if (heroZone) heroZone.style.display = 'none';
      if (mid) mid.style.display = 'none';
      if (authorsSec) authorsSec.style.display = 'none';
      if (catWrap)
        Array.from(catWrap.children).forEach(function (c) {
          c.style.display = 'none';
        });
      document.getElementById('sondakika-view')?.remove();
      categoryViewToken++;

      if (cat === 'yazarlar') {
        if (authorsSec) {
          authorsSec.style.display = 'block';
          authorsSec.scrollIntoView({ behavior: 'smooth' });
        }
      } else if (cat === 'son-dakika') {
        var list = newsPool.slice(0, 24);
        var grid =
          '<section class="section-wrap" id="sondakika-view" style="margin-top:8px">' +
          '<header class="sec-head">' +
          '<h2>SON DAKİKA</h2>' +
          '<span class="ah-bars-anim sec-bars"><i></i><i></i><i></i><i></i></span>' +
          '<span class="sec-line-grow"></span>' +
          '</header>' +
          '<div class="ah-mid-grid">';
        grid +=
          list
            .map(function (n) {
              return (
                '<article class="card-a">' +
                cardLinkOpen(n) +
                '<div class="img">' + newsImgHtml(n.image) + '</div>' +
                '<div class="cap">' +
                escapeHtml(n.title) +
                '</div>' +
                cardLinkClose() +
                aiOzetUiHtml(n) +
                '</article>'
              );
            })
            .join('') + '</div></section>';
        catWrap?.insertAdjacentHTML('beforebegin', grid);
        document.getElementById('sondakika-view')?.scrollIntoView({ behavior: 'smooth' });
      } else {
        renderCategoryListView(cat, btn.textContent.trim(), catWrap);
      }
    });
  }

  var categoryViewToken = 0;

  function categoryListHtml(title, list, slug) {
    var body = list.length
      ? '<div class="ah-cat-list">' +
        list
          .map(function (n) {
            return (
              '<article class="ah-cat-row">' +
              cardLinkOpen(n, 'ah-cat-row-link') +
              '<div class="ah-cat-row-img">' +
              newsImgHtml(n.image, { lazy: true }) +
              '</div>' +
              '<div class="ah-cat-row-body">' +
              '<div class="ah-cat-row-title">' +
              escapeHtml(n.title) +
              '</div>' +
              '<div class="ah-cat-row-meta">' +
              escapeHtml(n.sourceName || '') +
              (n.sourceName ? ' · ' : '') +
              escapeHtml(formatNewsDate(n.date)) +
              '</div>' +
              '</div>' +
              cardLinkClose() +
              aiOzetUiHtml(n) +
              '</article>'
            );
          })
          .join('') +
        '</div>'
      : '<p class="text-muted px-3">Bu kategoride şu an haber yok.</p>';

    return (
      '<section class="section-wrap" id="sondakika-view" data-view-category="' +
      escapeAttr(slug) +
      '" style="margin-top:8px">' +
      '<header class="sec-head">' +
      '<h2>' +
      escapeHtml(title) +
      '</h2>' +
      '<span class="ah-bars-anim sec-bars"><i></i><i></i><i></i><i></i></span>' +
      '<span class="sec-line-grow"></span>' +
      '<span class="ah-cat-count">' +
      list.length +
      ' haber</span>' +
      '</header>' +
      body +
      '</section>'
    );
  }

  async function renderCategoryListView(slug, label, catWrap) {
    var token = ++categoryViewToken;
    var title = String(label || slug).toLocaleUpperCase('tr-TR');
    catWrap?.insertAdjacentHTML(
      'beforebegin',
      '<section class="section-wrap" id="sondakika-view" style="margin-top:8px">' +
        '<p class="text-muted px-3">' +
        escapeHtml(title) +
        ' haberleri yükleniyor…</p></section>'
    );
    document.getElementById('sondakika-view')?.scrollIntoView({ behavior: 'smooth' });

    var list = await fetchNewsForCategory(slug, 30);
    if (token !== categoryViewToken) return;

    document.getElementById('sondakika-view')?.remove();
    catWrap?.insertAdjacentHTML('beforebegin', categoryListHtml(title, list, slug));
    var view = document.getElementById('sondakika-view');
    if (view && api.ensureNewsLinksNewTab) api.ensureNewsLinksNewTab(view);
    if (view && api.patchInternalNewsLinks) api.patchInternalNewsLinks(view);
    view?.scrollIntoView({ behavior: 'smooth' });
  }

  window.scrollToCat = function (slugOrName, e) {
    e.preventDefault();
    document.getElementById('main-logo')?.click();
    setTimeout(function () {
      var found = categoriesList.find(function (c) {
        return (
          c.slug === slugOrName ||
          c.name === slugOrName ||
          slugifyCatName(c.name) === slugifyCatName(slugOrName)
        );
      });
      var slugNav = found ? found.slug || slugifyCatName(found.name) : slugOrName;
      document.getElementById('sec-' + slugNav)?.scrollIntoView({ behavior: 'smooth' });
    }, 160);
  };

  document.addEventListener('click', function (e) {
    if (
      !e.target.closest('.ah-search-panel') &&
      !e.target.closest('#search-trigger')
    ) {
      document.getElementById('search-dropdown')?.classList.remove('open');
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeSearchPill();
  });

  window.scrollAuthors = function (dx) {
    document.getElementById('authors-scroller')?.scrollBy(dx, 0);
  };

  document.addEventListener(
    'error',
    function (e) {
      var t = e.target;
      if (!t || t.tagName !== 'IMG' || t.dataset.imgFallback) return;
      if (
        t.src &&
        (t.src.indexOf('placeholder.jpg') !== -1 ||
          t.src.indexOf('via.placeholder.com') !== -1 ||
          t.src.indexOf('ui-avatars.com') !== -1)
      )
        return;
      t.dataset.imgFallback = '1';
      t.src = window.newsApi.PLACEHOLDER_IMAGE;
      t.referrerPolicy = 'no-referrer';
    },
    true
  );

  document.addEventListener('DOMContentLoaded', function () {
    bootstrap().catch(function (err) {
      console.error('[home]', err);
      var msg = (err && err.message) || String(err);
      if (window.newsApi && window.newsApi.showApiBanner) {
        window.newsApi.showApiBanner(
          'Haberler yüklenemedi: ' +
            msg +
            ' — Backend: ' +
            (window.newsApi.API_ORIGIN || 'http://localhost:3000') +
            ' (npm run dev). Site: http://localhost:5502 veya http://localhost:3000. Not: NEWSDATA_API_KEY yalnızca sunucu tarafında canlı çekim içindir; liste /api/news ile gelir.',
          true
        );
      }
      var wrap = document.getElementById('ticker-marquee');
      if (wrap)
        wrap.innerHTML =
          '<span class="ticker-item">API: http://localhost:3000 — bağlantı veya sunucu hatası</span>';
      var slider = document.getElementById('hero-slider');
      if (slider)
        slider.innerHTML =
          '<div class="slide active"><div class="slide-body"><p>Backend çalışıyor mu kontrol edin.</p></div></div>';
    });
  });
})();
