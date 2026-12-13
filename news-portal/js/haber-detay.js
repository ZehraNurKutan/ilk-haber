(function () {
  'use strict';

  function parseHaberId() {
    var q = new URLSearchParams(window.location.search).get('id');
    if (q != null && /^\d+$/.test(String(q).trim())) {
      return String(q).trim();
    }
    var m = window.location.pathname.match(/\/haber\/(\d+)/i);
    if (m) return m[1];
    return null;
  }

  function apiOrigin() {
    if (window.newsApi && window.newsApi.API_ORIGIN) {
      return window.newsApi.API_ORIGIN;
    }
    var port = window.location.port;
    if (port === '5502' || port === '5173') {
      return (
        window.location.protocol +
        '//' +
        window.location.hostname +
        ':3000'
      );
    }
    return window.location.origin;
  }

  function placeholderSrc() {
    if (window.newsApi && window.newsApi.PLACEHOLDER_IMAGE) {
      return window.newsApi.PLACEHOLDER_IMAGE;
    }
    return '/placeholder.jpg';
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(s) {
    return escapeHtml(s).replace(/'/g, '&#39;');
  }

  function normalizeHaber(body) {
    if (!body || typeof body !== 'object') return null;
    var h = body.data && typeof body.data === 'object' ? body.data : body;
    if (h.baslik != null || h.icerik != null) {
      return {
        id: h.id,
        title: h.baslik || h.title || '',
        summary: h.ozet || h.summary || '',
        content: h.icerik || h.content || '',
        image_url: h.gorsel_url || h.image_url || h.image || '',
        category: h.kategori || h.category_name || '',
        source: h.kaynak || h.source || h.source_name || '',
        source_name: h.kaynak || h.source_name || '',
        date: h.tarih || h.date || h.published_at || h.created_at,
        link: h.url || h.link || h.original_url || null
      };
    }
    if (h.id != null) {
      return {
        id: h.id,
        title: h.title || '',
        summary: h.summary || '',
        content: h.content || '',
        image_url: h.image_url || h.image || h.cover_image || '',
        category: h.category_name || h.category || '',
        source: h.source || h.source_name || '',
        source_name: h.source_name || h.source || '',
        date: h.date || h.published_at || h.created_at,
        link: h.link || h.original_url || null
      };
    }
    return null;
  }

  function fetchHaber(id, base) {
    var urls = [
      base + '/api/haberler/' + encodeURIComponent(id),
      base + '/api/haber/' + encodeURIComponent(id),
      base + '/haber/' + encodeURIComponent(id) + '?format=json'
    ];
    var idx = 0;

    function tryNext() {
      if (idx >= urls.length) {
        return Promise.reject(new Error('Haber bulunamadı'));
      }
      var url = urls[idx++];
      return fetch(url, {
        headers: { Accept: 'application/json' }
      }).then(function (res) {
        var ct = (res.headers.get('content-type') || '').toLowerCase();
        if (!ct.includes('application/json')) {
          if (res.ok) return tryNext();
          throw new Error('Beklenmeyen yanıt: ' + res.status);
        }
        return res.json().then(function (body) {
          if (!res.ok) {
            if (res.status === 404) return tryNext();
            throw new Error(
              (body && (body.message || body.hata || body.error)) ||
                'HTTP ' + res.status
            );
          }
          var h = normalizeHaber(body);
          if (!h || h.id == null) throw new Error('Haber verisi boş');
          return h;
        });
      });
    }

    return tryNext();
  }

  function resolveImageUrl(raw) {
    var ph = placeholderSrc();
    if (!raw || !String(raw).trim()) return ph;
    var s = String(raw).trim();
    if (/^https?:\/\//i.test(s)) return s;
    if (window.newsApi && window.newsApi.mediaUrl) {
      return window.newsApi.mediaUrl(s);
    }
    var base = apiOrigin();
    return base + (s.startsWith('/') ? '' : '/') + s;
  }

  function renderHaber(kart, h) {
    document.title = (h.title || 'Haber') + ' | İlk Haber';
    var tarih = h.date || h.published_at || h.created_at;
    var tarihStr = tarih
      ? new Date(tarih).toLocaleString('tr-TR', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })
      : '—';
    var ph = placeholderSrc();
    var src = resolveImageUrl(h.image_url || h.image || '');
    var kategori = h.category ? String(h.category).trim() : '';
    var bodyHtml =
      h.content && String(h.content).trim()
        ? String(h.content)
        : '<p>' + escapeHtml(h.summary || 'İçerik yok.') + '</p>';

    var ext = h.link && String(h.link).trim();
    var kaynakBtn =
      ext && /^https?:\/\//i.test(ext)
        ? '<a class="haber-kaynak-dis" href="' +
          escapeAttr(ext) +
          '" target="_blank" rel="noopener noreferrer">Orijinal kaynakta oku ↗</a>'
        : '';

    kart.innerHTML =
      '<img class="haber-detay-gorsel" src="' +
      escapeAttr(src) +
      '" alt="' +
      escapeAttr(h.title) +
      '" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src=\'' +
      String(ph).replace(/'/g, "\\'") +
      '\'">' +
      '<div class="haber-detay-icerik">' +
      (kategori
        ? '<div class="detay-kategori" style="margin-bottom:10px">' +
          escapeHtml(kategori) +
          '</div>'
        : '') +
      '<h1 class="haber-detay-baslik">' +
      escapeHtml(h.title || '') +
      '</h1>' +
      '<div class="haber-detay-meta">' +
      '<strong>' +
      escapeHtml(h.source || h.source_name || 'İlk Haber') +
      '</strong> · ' +
      escapeHtml(tarihStr) +
      '</div>' +
      '<div class="haber-detay-metin">' +
      bodyHtml +
      '</div>' +
      kaynakBtn +
      '</div>';
  }

  var id = parseHaberId();
  var kart = document.getElementById('haber-kart');

  if (!kart) return;

  if (!id) {
    kart.innerHTML =
      '<div class="haber-hata">Geçersiz haber adresi. <a href="index.html">Ana sayfaya dön</a></div>';
    return;
  }

  var base = apiOrigin();

  fetchHaber(id, base)
    .then(function (h) {
      renderHaber(kart, h);
    })
    .catch(function (e) {
      console.error('[haber-detay]', e);
      kart.innerHTML =
        '<div class="haber-hata">Haber yüklenemedi: ' +
        escapeHtml(e.message || String(e)) +
        '<br><a href="index.html">← Ana Sayfa</a></div>';
      if (window.newsApi && window.newsApi.showApiBanner) {
        window.newsApi.showApiBanner(
          'Haber yüklenemedi — backend çalışıyor mu? (' +
            base +
            ')',
          true
        );
      }
    });
})();
