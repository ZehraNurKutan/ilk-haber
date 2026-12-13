/**
 * HaberAI — yüzen chat (Tobi tarzı). newsApi (js/api.js) gerekir.
 */
(function () {
  'use strict';

  var NS = 'haberai';
  var PANEL_W = 380;
  var PANEL_H = 520;
  var BTN_SIZE = 56;

  function stripHtml(html) {
    if (html == null) return '';
    var d = document.createElement('div');
    d.innerHTML = String(html);
    return (d.textContent || d.innerText || '').replace(/\s+/g, ' ').trim();
  }

  function injectStyles() {
    if (document.getElementById(NS + '-styles')) return;
    var css =
      '.' +
      NS +
      '-launcher{position:fixed;z-index:10050;right:20px;bottom:20px;width:' +
      BTN_SIZE +
      'px;height:' +
      BTN_SIZE +
      'px;border-radius:50%;background:#cc0000;color:#fff;font-weight:800;font-size:14px;letter-spacing:-0.02em;border:none;box-shadow:0 8px 24px rgba(204,0,0,.45);cursor:pointer;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,sans-serif}' +
      '.' +
      NS +
      '-launcher:hover{filter:brightness(1.08);transform:scale(1.03)}' +
      '.' +
      NS +
      '-launcher:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
      '.' +
      NS +
      '-panel{position:fixed;z-index:10049;right:20px;bottom:' +
      (20 + BTN_SIZE + 12) +
      'px;width:' +
      PANEL_W +
      'px;height:' +
      PANEL_H +
      'px;background:#fff;border-radius:12px;box-shadow:0 16px 48px rgba(0,0,0,.2);display:none;flex-direction:column;overflow:hidden;font-family:system-ui,-apple-system,sans-serif;border:1px solid #e5e5e5}' +
      '.' +
      NS +
      '-panel-open{display:flex}' +
      '.' +
      NS +
      '-head{display:flex;align-items:center;gap:10px;padding:12px 14px;background:#cc0000;color:#fff;flex-shrink:0}' +
      '.' +
      NS +
      '-head h2{font-size:15px;font-weight:700;margin:0;flex:1;line-height:1.25}' +
      '.' +
      NS +
      '-close{width:36px;height:36px;border:none;background:rgba(255,255,255,.2);color:#fff;border-radius:8px;cursor:pointer;font-size:18px;line-height:1;display:flex;align-items:center;justify-content:center}' +
      '.' +
      NS +
      '-close:hover{background:rgba(255,255,255,.35)}' +
      '.' +
      NS +
      '-sum-row{padding:8px 12px;background:#f5f5f5;border-bottom:1px solid #e8e8e8;display:none}' +
      '.' +
      NS +
      '-sum-row-visible{display:block}' +
      '.' +
      NS +
      '-sum-btn{width:100%;padding:10px 12px;border-radius:8px;border:1px solid #cc0000;background:#fff;color:#cc0000;font-weight:700;font-size:13px;cursor:pointer}' +
      '.' +
      NS +
      '-sum-btn:hover{background:#fff5f5}' +
      '.' +
      NS +
      '-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px;background:#fafafa}' +
      '.' +
      NS +
      '-msg{max-width:88%;padding:10px 12px;border-radius:12px;font-size:14px;line-height:1.45;white-space:pre-wrap;word-break:break-word}' +
      '.' +
      NS +
      '-msg-user{align-self:flex-end;background:#2563eb;color:#fff;border-bottom-right-radius:4px}' +
      '.' +
      NS +
      '-msg-ai{align-self:flex-start;background:#e8e8e8;color:#1a1a1a;border-bottom-left-radius:4px}' +
      '.' +
      NS +
      '-typing{display:none;align-self:flex-start;background:#e8e8e8;color:#444;padding:12px 16px;border-radius:12px;border-bottom-left-radius:4px}' +
      '.' +
      NS +
      '-typing-visible{display:flex;gap:5px;align-items:center}' +
      '.' +
      NS +
      '-dot{width:7px;height:7px;background:#888;border-radius:50%;animation:' +
      NS +
      '-bounce 1.2s ease infinite}' +
      '.' +
      NS +
      '-dot:nth-child(2){animation-delay:.15s}' +
      '.' +
      NS +
      '-dot:nth-child(3){animation-delay:.3s}' +
      '@keyframes ' +
      NS +
      '-bounce{0%,80%,100%{transform:translateY(0);opacity:.5}40%{transform:translateY(-6px);opacity:1}}' +
      '.' +
      NS +
      '-foot{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #e8e8e8;background:#fff;flex-shrink:0}' +
      '.' +
      NS +
      '-foot input{flex:1;border:1px solid #ccc;border-radius:8px;padding:10px 12px;font-size:14px;min-height:44px}' +
      '.' +
      NS +
      '-send{min-width:88px;border:none;border-radius:8px;background:#cc0000;color:#fff;font-weight:700;font-size:14px;cursor:pointer;padding:0 14px;min-height:44px}' +
      '.' +
      NS +
      '-send:disabled{opacity:.55;cursor:not-allowed}' +
      '.' +
      NS +
      '-err{color:#b00020;font-size:13px;padding:4px 2px}' +
      '.' +
      NS +
      '-welcome{font-size:13px;color:#666;line-height:1.5;padding:4px}' +
      '.' +
      NS +
      '-page-btn{margin-top:10px;margin-bottom:8px;padding:8px 14px;font-size:13px;font-weight:700;border-radius:8px;border:1px solid #cc0000;background:#fff;color:#cc0000;cursor:pointer}' +
      '.' +
      NS +
      '-page-btn:hover{background:#fff0f0}' +
      '@media(max-width:420px){.' +
      NS +
      '-panel{right:10px;left:10px;width:auto;height:min(520px,72vh);bottom:' +
      (16 + BTN_SIZE + 10) +
      'px}.' +
      NS +
      '-launcher{right:12px;bottom:12px}}';

    var st = document.createElement('style');
    st.id = NS + '-styles';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function isDetailPage() {
    var path = (location.pathname || '').toLowerCase();
    var slug = new URLSearchParams(location.search).get('slug');
    return slug && path.indexOf('detay.html') !== -1;
  }

  function slimNewsItem(n) {
    return {
      id: n.id,
      title: n.title,
      summary: n.summary ? stripHtml(n.summary) : '',
      category_name: n.category_name,
      slug: n.slug
    };
  }

  function articleToContextItem(article) {
    var sum = article.summary ? stripHtml(article.summary) : '';
    var body = stripHtml(article.content || '');
    return {
      id: article.id,
      title: article.title,
      summary: sum || body.slice(0, 500),
      category_name: article.category_name,
      slug: article.slug,
      content_excerpt: body.slice(0, 4000)
    };
  }

  function buildUi(root) {
    var launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.className = NS + '-launcher';
    launcher.setAttribute('aria-label', 'Yapay zeka asistanını aç');
    launcher.textContent = 'AI';

    var panel = document.createElement('div');
    panel.className = NS + '-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'HaberAI sohbet');

    panel.innerHTML =
      '<div class="' +
      NS +
      '-head">' +
      '<h2>HaberAI - Yapay Zeka Asistanı</h2>' +
      '<button type="button" class="' +
      NS +
      '-close" aria-label="Kapat">✕</button></div>' +
      '<div class="' +
      NS +
      '-sum-row" id="' +
      NS +
      '-sum-row"><button type="button" class="' +
      NS +
      '-sum-btn" id="' +
      NS +
      '-sum-inline">Bu haberi özetle</button></div>' +
      '<div class="' +
      NS +
      '-msgs" id="' +
      NS +
      '-msgs">' +
      '<div class="' +
      NS +
      '-typing" id="' +
      NS +
      '-typing" aria-hidden="true"><span class="' +
      NS +
      '-dot"></span><span class="' +
      NS +
      '-dot"></span><span class="' +
      NS +
      '-dot"></span></div></div>' +
      '<div class="' +
      NS +
      '-foot">' +
      '<input type="text" id="' +
      NS +
      '-input" placeholder="Sorunuzu yazın…" autocomplete="off" />' +
      '<button type="button" class="' +
      NS +
      '-send" id="' +
      NS +
      '-send">Gönder</button></div>';

    root.appendChild(panel);
    root.appendChild(launcher);

    var msgsEl = panel.querySelector('#' + NS + '-msgs');
    var typingEl = panel.querySelector('#' + NS + '-typing');

    return {
      launcher: launcher,
      panel: panel,
      msgs: msgsEl,
      typing: typingEl,
      input: panel.querySelector('#' + NS + '-input'),
      send: panel.querySelector('#' + NS + '-send'),
      close: panel.querySelector('.' + NS + '-close'),
      sumRow: panel.querySelector('#' + NS + '-sum-row'),
      sumInline: panel.querySelector('#' + NS + '-sum-inline')
    };
  }

  function appendBubble(msgsEl, typingEl, text, role) {
    var div = document.createElement('div');
    div.className = NS + '-msg ' + NS + '-msg-' + (role === 'user' ? 'user' : 'ai');
    div.textContent = text;
    msgsEl.insertBefore(div, typingEl);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  function showWelcome(msgsEl, typingEl) {
    var w = document.createElement('div');
    w.className = NS + '-welcome';
    w.textContent =
      'Merhaba! Son haberlere göre soru sorabilirsiniz (ör. “Bugün ekonomide ne var?”). Detay sayfasındaysanız “Bu haberi özetle”yi kullanın.';
    msgsEl.insertBefore(w, typingEl);
  }

  function setTyping(typingEl, msgsEl, on) {
    typingEl.classList.toggle(NS + '-typing-visible', on);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  async function fetchNewsContext(limit) {
    var data = await global.newsApi.newsList({ limit: limit || 20 });
    var items = (data && data.items) || [];
    return items.map(slimNewsItem);
  }

  async function runChat(userText, ui) {
    ui.send.disabled = true;
    setTyping(ui.typing, ui.msgs, true);

    try {
      var newsContext = await fetchNewsContext(20);

      var out = await global.newsApi.aiChat({
        message: userText,
        newsContext: newsContext
      });

      var reply =
        out && typeof out.reply === 'string'
          ? out.reply
          : out && out.data && typeof out.data.reply === 'string'
            ? out.data.reply
            : '';

      if (!reply && out && typeof out === 'string') reply = out;

      setTyping(ui.typing, ui.msgs, false);
      if (!reply) throw new Error('Boş yanıt');
      appendBubble(ui.msgs, ui.typing, reply, 'ai');
    } catch (e) {
      setTyping(ui.typing, ui.msgs, false);
      var err = document.createElement('div');
      err.className = NS + '-err';
      err.textContent =
        'Üzgünüm, bir hata oluştu: ' +
        (e && e.message ? e.message : String(e));
      ui.msgs.insertBefore(err, ui.typing);
      ui.msgs.scrollTop = ui.msgs.scrollHeight;
    } finally {
      ui.send.disabled = false;
    }
  }

  function injectPageSummarizeButton() {
    if (!isDetailPage()) return;
    var h1 = document.getElementById('haber-title');
    if (!h1 || document.getElementById(NS + '-page-summarize')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = NS + '-page-summarize';
    btn.className = NS + '-page-btn';
    btn.textContent = 'Bu haberi özetle';
    h1.parentNode.insertBefore(btn, h1.nextSibling);
    return btn;
  }

  function updateSumVisibility(ui) {
    var on = isDetailPage();
    if (ui.sumRow) {
      ui.sumRow.classList.toggle(NS + '-sum-row-visible', on);
    }
  }

  function openPanel(ui) {
    ui.panel.classList.add(NS + '-panel-open');
    ui.launcher.setAttribute('aria-expanded', 'true');
    updateSumVisibility(ui);
    setTimeout(function () {
      ui.input.focus();
    }, 100);
  }

  function closePanel(ui) {
    ui.panel.classList.remove(NS + '-panel-open');
    ui.launcher.setAttribute('aria-expanded', 'false');
  }

  async function summarizeArticle(ui) {
    var slug = new URLSearchParams(location.search).get('slug');
    if (!slug || !global.newsApi.newsBySlug) return;

    openPanel(ui);
    appendBubble(ui.msgs, ui.typing, 'Bu haberi özetle', 'user');

    ui.send.disabled = true;
    setTyping(ui.typing, ui.msgs, true);

    try {
      var article = await global.newsApi.newsBySlug(slug);
      var primary = articleToContextItem(article);
      var list = await fetchNewsContext(20);
      var filtered = list.filter(function (x) {
        return String(x.id) !== String(article.id);
      });
      var newsContext = [primary].concat(filtered).slice(0, 22);

      var out = await global.newsApi.aiChat({
        message:
          'Bu haberi özetle. Önemli noktaları madde madde, kısa ve net yaz.',
        newsContext: newsContext
      });

      var reply =
        out && typeof out.reply === 'string'
          ? out.reply
          : out && out.data && typeof out.data.reply === 'string'
            ? out.data.reply
            : '';

      setTyping(ui.typing, ui.msgs, false);
      if (!reply) throw new Error('Boş yanıt');
      appendBubble(ui.msgs, ui.typing, reply, 'ai');
    } catch (e) {
      setTyping(ui.typing, ui.msgs, false);
      var err = document.createElement('div');
      err.className = NS + '-err';
      err.textContent =
        'Özet alınamadı: ' + (e && e.message ? e.message : String(e));
      ui.msgs.insertBefore(err, ui.typing);
      ui.msgs.scrollTop = ui.msgs.scrollHeight;
    } finally {
      ui.send.disabled = false;
    }
  }

  function init() {
   if (typeof global === 'undefined' || !global.newsApi) {
      // eslint-disable-next-line no-console
      console.warn('[HaberAI] newsApi bulunamadı — önce js/api.js yükleyin.');
      return;
    }

    injectStyles();
    var ui = buildUi(document.body);
    var welcomed = false;

    ui.launcher.addEventListener('click', function () {
      var open = ui.panel.classList.contains(NS + '-panel-open');
      if (open) closePanel(ui);
      else {
        openPanel(ui);
        if (!welcomed) {
          welcomed = true;
          showWelcome(ui.msgs, ui.typing);
        }
      }
    });

    ui.close.addEventListener('click', function () {
      closePanel(ui);
    });

    function submit() {
      var text = (ui.input.value || '').trim();
      if (!text) return;
      ui.input.value = '';
      if (!welcomed) welcomed = true;
      appendBubble(ui.msgs, ui.typing, text, 'user');
      runChat(text, ui);
    }

    ui.send.addEventListener('click', submit);
    ui.input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') submit();
    });

    if (ui.sumInline) {
      ui.sumInline.addEventListener('click', function () {
        if (!welcomed) welcomed = true;
        summarizeArticle(ui);
      });
    }

    var pageBtn = injectPageSummarizeButton();
    if (pageBtn) {
      pageBtn.addEventListener('click', function () {
        summarizeArticle(ui);
      });
    }

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') closePanel(ui);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
