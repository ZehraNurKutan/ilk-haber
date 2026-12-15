(function (global) {
  'use strict';

  function apiOrigin() {
    if (global.newsApi && global.newsApi.API_ORIGIN) {
      return String(global.newsApi.API_ORIGIN);
    }
    return 'http://localhost:3000';
  }

  var tobiAcik = false;
  var kategoriMesgul = false;

  var KATEGORILER = [
    { slug: 'son-dakika', ad: 'Son Dakika', ikon: '⚡' },
    { slug: 'gundem', ad: 'Gündem', ikon: '📰' },
    { slug: 'ekonomi', ad: 'Ekonomi', ikon: '📈' },
    { slug: 'dunya', ad: 'Dünya', ikon: '🌍' },
    { slug: 'spor', ad: 'Spor', ikon: '⚽' },
    { slug: 'teknoloji', ad: 'Teknoloji', ikon: '💻' },
    { slug: 'magazin', ad: 'Magazin', ikon: '🎬' }
  ];

  function kategoriBariniKur() {
    var alan = document.getElementById('tobi-input-alan');
    if (!alan || document.getElementById('tobi-kategoriler')) return;
    var bar = document.createElement('div');
    bar.id = 'tobi-kategoriler';
    var baslik = document.createElement('div');
    baslik.className = 'tobi-kat-baslik';
    baslik.textContent = 'Kategoriler';
    var grid = document.createElement('div');
    grid.className = 'tobi-kat-grid';
    grid.id = 'tobi-kat-grid';
    KATEGORILER.forEach(function (kat) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tobi-kat-btn';
      btn.setAttribute('data-kategori', kat.slug);
      btn.appendChild(document.createTextNode(kat.ikon + ' ' + kat.ad));
      btn.addEventListener('click', function () {
        global.tobiKategori(kat.slug);
      });
      grid.appendChild(btn);
    });
    bar.appendChild(baslik);
    bar.appendChild(grid);
    alan.parentNode.insertBefore(bar, alan);
  }

  function kategoriButonlari(kilit) {
    var grid = document.getElementById('tobi-kat-grid');
    if (!grid) return;
    var buttons = grid.querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) buttons[i].disabled = !!kilit;
  }

  function haberListesiEkle(giris, rows) {
    var kutu = document.getElementById('tobi-mesajlar');
    if (!kutu) return;
    var div = document.createElement('div');
    div.className = 'tobi-msg tobi-bot tobi-liste';
    var baslik = document.createElement('div');
    baslik.className = 'tobi-liste-baslik';
    baslik.textContent = giris;
    div.appendChild(baslik);
    if (!rows.length) {
      var bos = document.createElement('div');
      bos.textContent = 'Bu kategoride şu an haber yok. Başka bir kategori seçebilirsin.';
      div.appendChild(bos);
    } else {
      var ul = document.createElement('ul');
      rows.forEach(function (row) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = 'haber-detay.html?id=' + encodeURIComponent(row.id);
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = row.title || 'Haber';
        li.appendChild(a);
        ul.appendChild(li);
      });
      div.appendChild(ul);
    }
    kutu.appendChild(div);
    kutu.scrollTop = kutu.scrollHeight;
  }

  global.tobiKategori = async function (slug) {
    if (kategoriMesgul) return;
    var kat = null;
    for (var i = 0; i < KATEGORILER.length; i++) {
      if (KATEGORILER[i].slug === slug) kat = KATEGORILER[i];
    }
    if (!kat) return;

    kategoriMesgul = true;
    kategoriButonlari(true);
    global.tobiMesajEkle(kat.ad, 'user');
    var yaziyor = global.tobiMesajEkle('Tobi bakıyor...', 'yazıyor');

    var url =
      apiOrigin() +
      '/haber?limit=5' +
      (kat.slug === 'son-dakika'
        ? ''
        : '&category=' + encodeURIComponent(kat.slug));

    try {
      var res = await fetch(url, { headers: { Accept: 'application/json' } });
      var json = await res.json().catch(function () {
        return {};
      });
      if (yaziyor && yaziyor.parentNode) yaziyor.remove();
      var rows = (json && json.data) || [];
      if (!res.ok) {
        global.tobiMesajEkle('Bu kategoriyi şu an açamadım 😔', 'bot');
      } else {
        haberListesiEkle(
          kat.slug === 'son-dakika'
            ? 'Son dakikada bunlar var:'
            : kat.ad + ' kategorisinde son haberler:',
          rows.slice(0, 5)
        );
      }
    } catch (e) {
      if (yaziyor && yaziyor.parentNode) yaziyor.remove();
      global.tobiMesajEkle('Bu kategoriyi şu an açamadım 😔', 'bot');
    } finally {
      kategoriMesgul = false;
      kategoriButonlari(false);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', kategoriBariniKur);
  } else {
    kategoriBariniKur();
  }

  global.tobiToggle = function () {
    tobiAcik = !tobiAcik;
    var box = document.getElementById('tobi-box');
    var badge = document.getElementById('tobi-badge');
    var toggleBtn = document.getElementById('tobi-toggle');
    if (box) box.style.display = tobiAcik ? 'flex' : 'none';
    if (badge) badge.style.display = 'none';
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', tobiAcik ? 'true' : 'false');
    if (tobiAcik) {
      var inp = document.getElementById('tobi-input');
      if (inp) setTimeout(function () { inp.focus(); }, 80);
    }
  };

  global.tobiMesajEkle = function (metin, tip) {
    var kutu = document.getElementById('tobi-mesajlar');
    if (!kutu) return null;
    var div = document.createElement('div');
    var suffix =
      tip === 'user' ? 'user' : tip === 'yazıyor' ? 'yazıyor' : 'bot';
    div.className = 'tobi-msg tobi-' + suffix;
    div.textContent = metin;
    kutu.appendChild(div);
    kutu.scrollTop = kutu.scrollHeight;
    return div;
  };

  global.tobiGonder = async function () {
    var input = document.getElementById('tobi-input');
    if (!input) return;
    var soru = String(input.value || '').trim();
    if (!soru) return;

    global.tobiMesajEkle(soru, 'user');
    input.value = '';

    var yaziyorDiv = global.tobiMesajEkle('Tobi yazıyor...', 'yazıyor');

    try {
      var res = await fetch(apiOrigin() + '/api/tobi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ soru: soru })
      });
      var data = await res.json().catch(function () {
        return {};
      });
      if (yaziyorDiv && yaziyorDiv.parentNode) yaziyorDiv.remove();

      if (!res.ok || (data.hata && !data.cevap)) {
        global.tobiMesajEkle(
          data.hata || 'Üzgünüm, şu an cevap veremiyorum 😔',
          'bot'
        );
        return;
      }

      global.tobiMesajEkle(data.cevap || '', 'bot');
    } catch (e) {
      if (yaziyorDiv && yaziyorDiv.parentNode) yaziyorDiv.remove();
      global.tobiMesajEkle('Üzgünüm, şu an cevap veremiyorum 😔', 'bot');
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
