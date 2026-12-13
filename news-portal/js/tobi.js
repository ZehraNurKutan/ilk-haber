(function (global) {
  'use strict';

  function apiOrigin() {
    if (global.newsApi && global.newsApi.API_ORIGIN) {
      return String(global.newsApi.API_ORIGIN);
    }
    return 'http://localhost:3000';
  }

  var tobiAcik = false;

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
