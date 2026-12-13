/**
 * Haber API — http://localhost:3000/api
 */
(function (global) {
  'use strict';

  /** API kökeni: backend (3000) üzerinden statik açılırsa aynı origin; aksi halde localhost:3000 */
  var API_ORIGIN = (function () {
    try {
      if (typeof window !== 'undefined' && window.location) {
        var loc = window.location;
        if (loc.protocol === 'file:') {
          return 'http://localhost:3000';
        }
        var q = new URLSearchParams(loc.search || '').get('api');
        if (q && /^https?:\/\//i.test(String(q).trim())) {
          return String(q).trim().replace(/\/$/, '');
        }
        var ls =
          window.localStorage &&
          window.localStorage.getItem('newsApiOrigin');
        if (ls && /^https?:\/\//i.test(String(ls).trim())) {
          return String(ls).trim().replace(/\/$/, '');
        }
        var host = loc.hostname;
        var port = loc.port || (loc.protocol === 'https:' ? '443' : '80');
        if (
          (host === 'localhost' || host === '127.0.0.1') &&
          port === '3000'
        ) {
          return loc.origin;
        }
      }
    } catch (e) {
      /* yoksay */
    }
    return 'http://localhost:3000';
  })();

  function unwrapNewsItems(payload) {
    if (Array.isArray(payload)) return payload;
    if (payload && Array.isArray(payload.items)) return payload.items;
    if (
      payload &&
      payload.data &&
      Array.isArray(payload.data.items)
    ) {
      return payload.data.items;
    }
    if (payload && Array.isArray(payload.data)) return payload.data;
    return [];
  }
  var API_BASE = API_ORIGIN + '/api';
  /** Kapak görseli yoksa — news-portal köküne göre (5502 ve 3000) */
  var PLACEHOLDER_IMAGE = (function () {
    try {
      if (typeof window !== 'undefined' && window.location) {
        var p = window.location.pathname || '';
        if (p.indexOf('/news-portal') !== -1) {
          return p.replace(/\/[^/]*$/, '').replace(/\/?$/, '') + '/placeholder.jpg';
        }
      }
    } catch (e) {
      /* yoksay */
    }
    return 'placeholder.jpg';
  })();

  /** img onerror — placeholder (React onError eşdeğeri) */
  function imgOnErrorAttr() {
    var ph = PLACEHOLDER_IMAGE.replace(/'/g, "\\'");
    return ' onerror="this.onerror=null;this.src=\'' + ph + '\'"';
  }

  function storageToken() {
    try {
      return localStorage.getItem('haberAuthToken');
    } catch (e) {
      return null;
    }
  }

  function showApiBanner(message, isError) {
    var el = document.getElementById('api-error-banner');
    if (!el) return;
    el.textContent = message || '';
    el.hidden = !message;
    el.setAttribute('role', 'alert');
    el.style.background = isError ? '#7f1d1d' : '#0c2340';
    el.style.color = '#fff';
  }

  function mediaUrl(path) {
    if (path == null || path === '') return PLACEHOLDER_IMAGE;
    var s = String(path).trim();
    if (/^https?:\/\//i.test(s)) return s;
    return API_ORIGIN + (s.startsWith('/') ? '' : '/') + s;
  }

  async function parseBody(res) {
    var ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) return res.json();
    return { success: false, message: await res.text() };
  }

  /** @returns {Promise<any>} unwrap edilmiş data */
  async function apiFetch(path, options) {
    options = options || {};
    var url = API_BASE + (path.startsWith('/') ? path : '/' + path);
    var headers = Object.assign({}, options.headers || {});
    var token =
      options.token !== undefined ? options.token : storageToken();
    if (token != null && String(token).trim() !== '')
      headers.Authorization = 'Bearer ' + String(token).trim();

    var body = options.body;
    var isForm = body instanceof FormData;
    if (!isForm && body != null && typeof body === 'object') {
      body = JSON.stringify(body);
      if (!headers['Content-Type'])
        headers['Content-Type'] = 'application/json';
    }
    if (isForm) delete headers['Content-Type'];

    var res;
    try {
      res = await fetch(url, {
        method: options.method || 'GET',
        headers: headers,
        body: body
      });
    } catch (e) {
      console.error('[newsApi]', url, e);
      var networkMsg =
        (e && e.message) ||
        'Ağ hatası — backend (http://localhost:3000) çalışıyor mu?';
      showApiBanner(networkMsg, true);
      throw e;
    }

    var json = await parseBody(res);
    if (!res.ok) {
      var msg =
        json && (json.message || json.error)
          ? String(json.message || json.error)
          : 'HTTP ' + res.status;
      console.error('[newsApi]', url, res.status, msg);
      var err = new Error(msg);
      err.status = res.status;
      err.body = json;
      throw err;
    }
    if (json && typeof json === 'object' && 'success' in json) {
      if (json.success === false) {
        var failMsg = json.message || 'API başarısız';
        console.error('[newsApi]', url, failMsg);
        throw new Error(failMsg);
      }
      /* Bazı uçlar { success, data }; bazıları düz { success, token, user } dönebilir */
      if (Object.prototype.hasOwnProperty.call(json, 'data'))
        return json.data;
      return json;
    }
    return json;
  }

  /** Haber kartı / dış linkler — yeni sekme */
  var NEWS_LINK_ATTRS = ' target="_blank" rel="noopener noreferrer"';

  function isInternalNewsHref(href) {
    if (!href || href === '#') return false;
    if (/haber-detay\.html/i.test(href)) return true;
    if (/^\/?haber\/\d+/i.test(href)) return true;
    if (/detay\.html/i.test(href)) return true;
    if (/^https?:\/\//i.test(href)) {
      try {
        var u = new URL(href, window.location.origin);
        if (/\/haber\/\d+/i.test(u.pathname)) return true;
        if (/detay\.html/i.test(u.pathname)) return true;
      } catch (e) {
        return false;
      }
      return false;
    }
    return false;
  }

  function haberDetailPath(id) {
    if (id == null || String(id).trim() === '') return 'index.html';
    return (
      'haber-detay.html?id=' + encodeURIComponent(String(id).trim())
    );
  }

  function ensureNewsLinksNewTab(root) {
    var scope = root || document;
    var nodes = scope.querySelectorAll(
      'a.news-card-link, a.haber-kart, a.ilgili-kart, a.slide-card-link, a.ticker-item.news-card-link, a.search-res.news-card-link'
    );
    nodes.forEach(function (a) {
      var href = (a.getAttribute('href') || '').trim();
      if (!href || href === '#' || href.indexOf('javascript:') === 0) return;
      if (isInternalNewsHref(href)) {
        a.target = '_self';
        a.removeAttribute('rel');
        return;
      }
      if (/^https?:\/\//i.test(href)) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
    });
  }

  global.newsApi = {
    API_ORIGIN: API_ORIGIN,
    API_BASE: API_BASE,
    PLACEHOLDER_IMAGE: PLACEHOLDER_IMAGE,
    NEWS_LINK_ATTRS: NEWS_LINK_ATTRS,
    ensureNewsLinksNewTab: ensureNewsLinksNewTab,
    /** Site içi /haber/* linklerinde target=_blank uygulanmaz */
    patchInternalNewsLinks: function (root) {
      var scope = root || document;
      scope
        .querySelectorAll(
          'a.news-card-link[href*="haber-detay.html"], a.news-card-link[href*="/haber/"], a.news-card-link[href*="detay.html"], a.haber-kart[href*="haber-detay.html"]'
        )
        .forEach(function (a) {
          a.target = '_self';
          a.removeAttribute('rel');
        });
    },
    mediaUrl: mediaUrl,
    haberDetailPath: haberDetailPath,
    isInternalNewsHref: isInternalNewsHref,
    imgOnErrorAttr: imgOnErrorAttr,
    showApiBanner: showApiBanner,
    fetch: apiFetch,
    getStorageToken: storageToken,

    categories: function () {
      return apiFetch('/categories');
    },
    newsList: function (params) {
      var q =
        typeof params === 'string'
          ? params
          : new URLSearchParams(params || {}).toString();
      return apiFetch('/news' + (q ? '?' + q : '')).then(function (data) {
        if (data && typeof data === 'object' && Array.isArray(data.items)) {
          return data;
        }
        return { items: unwrapNewsItems(data), page: 1, limit: 0, total: 0 };
      });
    },
    newsFeatured: function () {
      return apiFetch('/news/featured').then(function (data) {
        return unwrapNewsItems(data);
      });
    },
    unwrapNewsItems: unwrapNewsItems,
    newsAdminAll: function (params, token) {
      var q = new URLSearchParams(params || {}).toString();
      return apiFetch('/news/admin/all' + (q ? '?' + q : ''), {
        token: token
      });
    },
    newsBySlug: function (slug) {
      return apiFetch('/news/' + encodeURIComponent(slug));
    },
    /** `/api/haberler/:id` — düz JSON (TR), `success` zarfı yok */
    legacyHaberById: async function (id) {
      var url = API_BASE + '/haberler/' + encodeURIComponent(String(id));
      var res;
      try {
        res = await fetch(url);
      } catch (e) {
        console.error('[newsApi]', url, e);
        var nw =
          (e && e.message) ||
          'Ağ hatası — backend (http://localhost:3000) çalışıyor mu?';
        showApiBanner(nw, true);
        throw e;
      }
      var json = await parseBody(res);
      if (!res.ok) {
        var msg =
          (json && (json.hata || json.message || json.error)) ||
          'HTTP ' + res.status;
        console.error('[newsApi]', url, res.status, msg);
        throw new Error(msg);
      }
      return json;
    },
    aiChat: function (payload) {
      return apiFetch('/ai/chat', {
        method: 'POST',
        body: payload
      });
    },
    commentsByNewsId: function (newsId) {
      return apiFetch('/comments/news/' + newsId);
    },
    postComment: function (newsId, bodyObj, token) {
      return apiFetch('/comments/news/' + newsId, {
        method: 'POST',
        body: bodyObj,
        token: token
      });
    },
    adminStats: function (token) {
      return apiFetch('/admin/stats', { token: token });
    },
    login: function (email, password) {
      /* Açıkça Authorization gönderme (bazı ortamlarda eski token sorun çıkarır) */
      return apiFetch('/auth/login', {
        method: 'POST',
        body: { email: email, password: password },
        token: ''
      });
    },
    tags: function () {
      return apiFetch('/tags');
    },
    createTag: function (payload, token) {
      return apiFetch('/tags', {
        method: 'POST',
        body: payload,
        token: token
      });
    },
    deleteNewsById: function (id, token) {
      return apiFetch('/news/' + encodeURIComponent(id), {
        method: 'DELETE',
        token: token
      });
    },
    createNews: function (payload, token) {
      return apiFetch('/news', {
        method: 'POST',
        body: payload,
        token: token
      });
    },
    updateNewsById: function (id, payload, token) {
      return apiFetch('/news/' + encodeURIComponent(id), {
        method: 'PUT',
        body: payload,
        token: token
      });
    },
  };

  function escapeAiHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var AI_BTN_HTML_OZET =
    '<span class="ai-btn__inner"><span class="ai-btn__mark" aria-hidden="true"></span><span class="ai-btn__txt">AI Özet</span></span>';
  var AI_BTN_HTML_YUKLEN =
    '<span class="ai-btn__inner ai-btn__inner--loading"><span class="spinner"></span><span class="ai-btn__txt">Yükleniyor...</span></span>';

  function aiOzetCloseUi(btn, kutu) {
    if (!kutu) return;
    kutu.classList.remove('acik');
    kutu.style.display = 'none';
    if (btn) {
      btn.hidden = false;
      btn.disabled = false;
      btn.innerHTML = AI_BTN_HTML_OZET;
      btn.classList.remove('aktif');
    }
  }

  global.aiOzetKapatKart = function (el) {
    var kutu = el && el.closest ? el.closest('.ai-kutu') : null;
    if (!kutu || !kutu.classList.contains('acik')) return;
    var wrap = kutu.closest('.ai-ozet-wrap');
    var btn = wrap && wrap.querySelector('.ai-btn');
    aiOzetCloseUi(btn, kutu);
  };

  function stripTagsForAi(html) {
    if (!html) return '';
    return String(html)
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async function resolveOzetContent(btn) {
    var content =
      (btn.dataset && btn.dataset.content) ||
      (btn.dataset && btn.dataset.icerik) ||
      '';
    content = String(content || '').trim();
    if (content.length >= 40) return content;

    var haberId = btn.dataset && btn.dataset.haberId;
    if (!haberId) {
      return content || (btn.dataset.baslik || '').trim();
    }

    try {
      var res = await fetch(
        API_ORIGIN + '/api/haber/' + encodeURIComponent(haberId) + '?format=json',
        { headers: { Accept: 'application/json' } }
      );
      var data = await res.json().catch(function () {
        return {};
      });
      if (!res.ok) {
        throw new Error((data && data.message) || 'Haber alınamadı');
      }
      var h = data.data || data;
      var full =
        stripTagsForAi(h.content) ||
        stripTagsForAi(h.summary) ||
        String(h.title || '').trim();
      return full || content || (btn.dataset.baslik || '').trim();
    } catch (e) {
      console.warn('[aiOzet] haber içeriği yüklenemedi:', e);
      return content || (btn.dataset.baslik || '').trim();
    }
  }

  /** Groq özet — POST /api/ozet (toggle + önbellek) */
  global.aiOzet = async function (btn) {
    var kutu = btn.nextElementSibling;
    if (!kutu || !kutu.classList || !kutu.classList.contains('ai-kutu')) {
      var w = btn.closest('.ai-ozet-wrap');
      kutu = w ? w.querySelector('.ai-kutu') : null;
    }
    if (!kutu || !kutu.classList) return;

    // Toggle: açıksa kapat
    if (kutu.classList.contains('acik')) {
      aiOzetCloseUi(btn, kutu);
      return;
    }

    // Özet daha önce yüklendiyse sadece aç
    if (kutu.dataset.yuklendi === '1') {
      kutu.classList.add('acik');
      kutu.style.display = 'block';
      btn.hidden = true;
      btn.innerHTML = AI_BTN_HTML_OZET;
      btn.classList.remove('aktif');
      return;
    }

    btn.hidden = false;
    btn.disabled = true;
    btn.innerHTML = AI_BTN_HTML_YUKLEN;
    kutu.style.display = 'block';
    kutu.classList.add('acik');
    kutu.innerHTML =
      '<div class="ai-yukleniyor"><span class="spinner"></span> Yükleniyor...</div>';

    try {
      var content = await resolveOzetContent(btn);
      if (!content) {
        throw new Error('Özet için haber içeriği bulunamadı');
      }

      var res = await fetch(API_ORIGIN + '/api/ozet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: content })
      });
      var data = await res.json().catch(function () {
        return {};
      });
      if (!res.ok) {
        throw new Error(
          (data && data.hata) || 'Özet alınamadı (HTTP ' + res.status + ')'
        );
      }
      var oz = data.ozet != null ? String(data.ozet) : '';
      if (!oz.trim()) {
        throw new Error((data && data.hata) || 'Boş özet döndü');
      }

      kutu.dataset.yuklendi = '1';
      kutu.innerHTML =
        '<div class="ai-ozet-kart">' +
        '<div class="ai-ozet-kart-top">' +
        '<div class="ai-ozet-header">' +
        '<span class="ai-icon">✨</span>' +
        '<span class="ai-baslik">Yapay Zeka Özeti</span>' +
        '<span class="ai-model">Groq · GPT-OSS 120B</span>' +
        '</div>' +
        '<button type="button" class="ai-ozet-kart-close" onclick="aiOzetKapatKart(this)" aria-label="Özeti kapat">×</button>' +
        '</div>' +
        '<p class="ai-ozet-metin">' +
        escapeAiHtml(oz) +
        '</p>' +
        '</div>';

      btn.disabled = false;
      btn.hidden = true;
      btn.innerHTML = AI_BTN_HTML_OZET;
      btn.classList.remove('aktif');
    } catch (e) {
      kutu.innerHTML =
        '<p style="color:red;padding:10px">' +
        escapeAiHtml((e && e.message) || 'Hata oluştu, tekrar deneyin.') +
        '</p>';
      btn.disabled = false;
      btn.hidden = false;
      btn.innerHTML = AI_BTN_HTML_OZET;
      btn.classList.remove('aktif');
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
