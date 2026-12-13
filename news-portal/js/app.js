(() => {
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  let newsData = [];
  let currentSlide = 0;
  let slideInterval;
  let currentSlug = null;

  function escAttr(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;');
  }

  function escHtmlLite(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function goNewsDetailFromDataset(el) {
    if (!el) return;
    const id = el.getAttribute('data-id');
    const slug = el.getAttribute('data-slug');
    if (id != null && String(id).trim() !== '') {
      window.location.href =
        'haber-detay.html?id=' + encodeURIComponent(String(id).trim());
      return;
    }
    if (slug != null && String(slug).trim() !== '') {
      window.location.href =
        'detay.html?slug=' + encodeURIComponent(String(slug).trim());
    }
  }

  // Live Clock
  function initClock() {
    const clockEl = $('#live-clock');
    if (!clockEl) return;
    
    function updateClock() {
      const now = new Date();
      clockEl.textContent = now.toLocaleTimeString('tr-TR');
    }
    
    updateClock();
    setInterval(updateClock, 1000);
  }

  // Format Date
  function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  // Determine Badge Class
  function getBadgeClass(category) {
    if (!category) return 'default';
    const cat = category.toLowerCase();
    if (cat.includes('spor')) return 'spor';
    if (cat.includes('magazin')) return 'magazin';
    if (cat.includes('son dakika') || cat.includes('sondakika')) return 'sondakika';
    return 'default';
  }

  // Render Hero Slider
  function renderSlider(topNews) {
    const sliderEl = $('#hero-slider');
    const dotsEl = $('#slider-indicators');
    if (!sliderEl || !dotsEl || topNews.length === 0) return;

    let slidesHtml = '';
    let dotsHtml = '';

    topNews.forEach((item, idx) => {
      const active = idx === 0 ? 'active' : '';
      const imgUrl = item.image || item.image_url || 'https://picsum.photos/seed/news/1200/800';
      const catLabel = item.category || 'Gündem';
      
      slidesHtml += `
        <div class="slide ${active}" data-index="${idx}" data-slug="${escAttr(item.slug)}" data-id="${item.id != null ? escAttr(String(item.id)) : ''}">
          <img src="${imgUrl}" class="slide-img" alt="">
          <div class="slide-overlay">
            <div class="slide-date">${catLabel.toUpperCase()} • ${formatDate(item.date)}</div>
            <h2 class="slide-title">${escHtmlLite(item.title)}</h2>
          </div>
        </div>
      `;
      dotsHtml += `<div class="dot ${active}" data-index="${idx}"></div>`;
    });

    sliderEl.innerHTML = slidesHtml;
    dotsEl.innerHTML = dotsHtml;

    // Slide Logic
    const slides = $$('.slide');
    const dots = $$('.dot');

    function goToSlide(n) {
      slides[currentSlide].classList.remove('active');
      dots[currentSlide].classList.remove('active');
      currentSlide = (n + slides.length) % slides.length;
      slides[currentSlide].classList.add('active');
      dots[currentSlide].classList.add('active');
    }

    function nextSlide() {
      goToSlide(currentSlide + 1);
    }

    // Auto transition
    function startSlideShow() {
      slideInterval = setInterval(nextSlide, 5000);
    }

    function stopSlideShow() {
      clearInterval(slideInterval);
    }

    startSlideShow();

    // Hover pause
    const container = $('#slider-container');
    container.addEventListener('mouseenter', stopSlideShow);
    container.addEventListener('mouseleave', startSlideShow);

    // Dot clicks
    dots.forEach(dot => {
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(e.target.getAttribute('data-index'));
        goToSlide(idx);
      });
    });

    // Slide clicks -> site içi detay
    slides.forEach(slide => {
      slide.addEventListener('click', () => {
        goNewsDetailFromDataset(slide);
      });
    });
  }

  // Render Grid
  function renderGrid(restNews) {
    const gridEl = $('#news-grid');
    if (!gridEl) return;

    let html = '';
    restNews.forEach((item) => {
      const imgUrl = item.image || item.image_url || 'https://picsum.photos/seed/news/800/500';
      const badgeType = getBadgeClass(item.category);
      const catLabel = item.category || 'Haber';

      html += `
        <div class="card" data-slug="${escAttr(item.slug)}" data-id="${item.id != null ? escAttr(String(item.id)) : ''}">
          <div class="card-img-wrap">
            <div class="badge ${badgeType}">${catLabel}</div>
            <img src="${imgUrl}" class="card-img" alt="">
          </div>
          <div class="card-content">
            <span class="card-date">${formatDate(item.date)}</span>
            <h3 class="card-title">${escHtmlLite(item.title)}</h3>
            <div class="card-excerpt">${escHtmlLite(item.excerpt || '')}</div>
          </div>
        </div>
      `;
    });

    gridEl.innerHTML = html;

    $$('.card').forEach(card => {
      card.addEventListener('click', () => {
        goNewsDetailFromDataset(card);
      });
    });
  }

  // Modal Logic
  async function openModal(slug) {
    if (!slug) return;
    currentSlug = slug;
    
    // Reset AI Box
    const aiContainer = $('#ai-summary-container');
    const aiBox = $('#ai-summary-box');
    const aiBtn = $('#btn-ai-summary');
    aiContainer.classList.add('hidden');
    aiBox.innerHTML = '';
    aiBtn.innerHTML = '<span class="btn-icon">✨</span> AI ile Özetle';
    aiBtn.disabled = false;

    try {
      const article = await window.api.getNewsBySlug(slug);
      
      $('#modal-img').src = article.image || article.image_url || '';
      $('#modal-date').textContent = formatDate(article.date);
      $('#modal-title').textContent = article.title || '';
      $('#modal-text').innerHTML = article.content ? article.content.replace(/\n/g, '<br>') : '';
      
      $('#article-modal').classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    } catch (e) {
      console.error("Haber detay hatası:", e);
      alert("Haber yüklenemedi. Lütfen daha sonra tekrar deneyin.");
    }
  }

  function closeModal() {
    $('#article-modal').classList.add('hidden');
    document.body.style.overflow = '';
    currentSlug = null;
  }

  // AI Summary Logic
  async function handleAiSummary() {
    if (!currentSlug) return;

    const aiBtn = $('#btn-ai-summary');
    const aiContainer = $('#ai-summary-container');
    const aiBox = $('#ai-summary-box');

    // Loading State
    aiBtn.innerHTML = '<span class="btn-icon">⏳</span> Özetleniyor...';
    aiBtn.disabled = true;

    try {
      const res = await window.api.getNewsSummary(currentSlug);
      // Determine the summary text based on standard response formats
      const summaryText = typeof res === 'object' ? (res.summary || res.content || JSON.stringify(res)) : res;
      
      if (!summaryText) throw new Error("Boş içerik");

      aiBtn.innerHTML = '<span class="btn-icon">✅</span> Özetlendi';
      aiContainer.classList.remove('hidden');
      
      // Clear box and start typewriter
      aiBox.innerHTML = '';
      typeWriterEffect(aiBox, summaryText);

    } catch (e) {
      console.error("AI özet hatası:", e);
      aiBtn.innerHTML = '<span class="btn-icon">⚠️</span> Özet şu an alınamıyor';
      
      // Reset button after 3 seconds so user can retry
      setTimeout(() => {
        if(currentSlug) {
          aiBtn.innerHTML = '<span class="btn-icon">✨</span> AI ile Özetle';
          aiBtn.disabled = false;
        }
      }, 3000);
    }
  }

  function typeWriterEffect(element, text, speed = 15) {
    let i = 0;
    element.innerHTML = '<span class="typewriter-cursor"></span>';
    
    function type() {
      if (i < text.length) {
        // Insert character before cursor
        element.innerHTML = text.substring(0, i + 1) + '<span class="typewriter-cursor"></span>';
        i++;
        setTimeout(type, speed);
      } else {
        // Remove cursor when done
        element.innerHTML = text;
      }
    }
    type();
  }

  // Auth Button (Placeholder since modal is not requested in this design)
  function setupAuth() {
    const loginBtn = $('#btn-login');
    if (loginBtn) {
      loginBtn.addEventListener('click', () => {
        const token = window.api.getToken();
        if (token) {
          window.api.setToken(null);
          loginBtn.textContent = 'Login';
          alert('Çıkış yapıldı.');
        } else {
          // A minimal placeholder login
          const email = prompt('Email adresiniz:');
          if (email) {
            window.api.setToken('dummy-token-' + email);
            loginBtn.textContent = 'Logout';
          }
        }
      });
      
      // Init state
      if (window.api.getToken()) {
        loginBtn.textContent = 'Logout';
      }
    }
  }

  // Initialization
  async function init() {
    initClock();
    setupAuth();

    $('#btn-close-modal')?.addEventListener('click', closeModal);
    $('#article-modal')?.addEventListener('click', (e) => {
      // Close only if clicked on the dark overlay, not inside content
      if (e.target.id === 'article-modal') closeModal();
    });
    
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('#article-modal').classList.contains('hidden')) {
        closeModal();
      }
    });

    $('#btn-ai-summary')?.addEventListener('click', handleAiSummary);

    try {
      newsData = await window.api.getNews();
      if (newsData && newsData.length > 0) {
        const topNews = newsData.slice(0, 3);
        const restNews = newsData.slice(3);
        
        renderSlider(topNews);
        renderGrid(restNews);
      }
    } catch (e) {
      console.error('Haberler alınamadı:', e);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
