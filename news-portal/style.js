console.log('style.js YÜKLENDI');

document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;
    const isIndexPage =
        path === '/' ||
        path.endsWith('/index.html') ||
        path.endsWith('/news-portal/') ||
        path.endsWith('/news-portal');

    const toCategoryPool = (items, keyword) => {
        return items.filter((item) => {
            if (!item || !item.slug || !item.category) return false;
            return String(item.category).toLowerCase().includes(keyword);
        });
    };

    const takeNextWithSlug = (...pools) => {
        for (const pool of pools) {
            if (!Array.isArray(pool)) continue;
            const next = pool.find((item) => item && item.slug);
            if (!next) continue;
            const idx = pool.indexOf(next);
            if (idx > -1) pool.splice(idx, 1);
            return next;
        }
        return null;
    };

    const setCardLinks = (anchors, primaryPool, fallbackPool) => {
        anchors.forEach((anchor) => {
            const item = takeNextWithSlug(primaryPool, fallbackPool);
            if (!item) return;
            anchor.href =
                item.id != null
                    ? `haber-detay.html?id=${encodeURIComponent(String(item.id))}`
                    : `detay.html?slug=${encodeURIComponent(item.slug)}`;
            anchor.target = '_blank';
            anchor.rel = 'noopener noreferrer';
        });
    };

    const ensureSonDakikaLinks = (newsItems, sonDakikaPool, fallbackPool) => {
        const sonDakikaRow = document.querySelector('#sondakika + .row');
        if (!sonDakikaRow) return;

        const cards = sonDakikaRow.querySelectorAll('.card');
        cards.forEach((card) => {
            const cardBody = card.querySelector('.card-body');
            if (!cardBody) return;

            let detailLink = cardBody.querySelector('.news-detail-link');
            if (!detailLink) {
                detailLink = document.createElement('a');
                detailLink.className = 'btn btn-outline-dark btn-sm w-100 mt-2 news-detail-link';
                detailLink.textContent = 'Habere Git';
                cardBody.appendChild(detailLink);
            }

            const item = takeNextWithSlug(sonDakikaPool, fallbackPool, newsItems);
            if (!item) return;
            detailLink.href =
                item.id != null
                    ? `haber-detay.html?id=${encodeURIComponent(String(item.id))}`
                    : `detay.html?slug=${encodeURIComponent(item.slug)}`;
            detailLink.target = '_blank';
            detailLink.rel = 'noopener noreferrer';
        });
    };

    const bindHomepageNewsLinks = async () => {
        if (!isIndexPage) return;

        try {
            const apiOrigin =
                (window.newsApi && window.newsApi.API_ORIGIN) ||
                'http://localhost:3000';
            const response = await fetch(
                apiOrigin + '/api/news?page=1&limit=120'
            );
            if (!response.ok) return;

            const json = await response.json();
            const unwrap =
                window.newsApi && window.newsApi.unwrapNewsItems
                    ? window.newsApi.unwrapNewsItems
                    : function (p) {
                          if (Array.isArray(p)) return p;
                          if (p && Array.isArray(p.items)) return p.items;
                          if (p && p.data && Array.isArray(p.data.items))
                              return p.data.items;
                          if (p && Array.isArray(p.data)) return p.data;
                          return [];
                      };
            const items = unwrap(json);
            if (!items.length) return;

            const fallbackPool = items.filter((item) => item && item.slug);
            const featuredPool = items.filter((item) => item && item.slug && item.featured);
            const sonDakikaPool = toCategoryPool(items, 'son');
            const sporPool = toCategoryPool(items, 'spor');
            const magazinPool = toCategoryPool(items, 'magazin');

            const carouselAnchors = document.querySelectorAll('#carouselExampleControls .carousel-item a');
            setCardLinks(carouselAnchors, featuredPool, fallbackPool);

            ensureSonDakikaLinks(items, sonDakikaPool, fallbackPool);

            const sporAnchors = document.querySelectorAll('#sporSlider .carousel-item a.btn');
            setCardLinks(sporAnchors, sporPool, fallbackPool);

            const magazinAnchors = document.querySelectorAll('#magazin + .row a.btn.btn-dark');
            setCardLinks(magazinAnchors, magazinPool, fallbackPool);
        } catch (err) {
            console.error('Anasayfa haberleri yüklenemedi:', err);
            // Backend geçici olarak kapalıysa mevcut statik linkler çalışmaya devam eder.
        }
    };

    bindHomepageNewsLinks();

    // --- ELEMANLAR ---
    const launcher = document.getElementById('ai-chat-launcher');
    const windowChat = document.getElementById('ai-chat-window');
    const closeBtn = document.getElementById('close-chat');
    const aiInput = document.getElementById('ai-input');
    const aiSend = document.getElementById('ai-send');
    const aiMessages = document.getElementById('ai-messages');
    const quickReplies = document.getElementById('quick-replies');

    // --- TOBi ASİSTAN MANTIĞI ---

    let isFirstOpen = true;

    // Aç/Kapat Toggle
    const toggleChat = () => {
        if (!windowChat) return;
        windowChat.classList.toggle('hidden');

        if (!windowChat.classList.contains('hidden')) {
            if (isFirstOpen) {
                showInitialGreeting();
                isFirstOpen = false;
            }
            if (aiInput) aiInput.focus();
        }
    };

    if (launcher) launcher.addEventListener('click', toggleChat);
    if (closeBtn) closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        windowChat.classList.add('hidden');
    });

    // Başlangıç Karşılaması
    const showInitialGreeting = () => {
        appendMessage('system', "Merhaba! Ben TOBi, İlk Haber asistanınız. Bugün size nasıl yardımcı olabilirim?");
        showQuickReplies([
            { text: "🔥 Son Dakika", value: "son dakika haberleri neler?" },
            { text: "⚽ Spor Özeti", value: "spor dünyasında ne var?" },
            { text: "🌟 Magazin", value: "magazin turu yapalım" }
        ]);
    };

    const showQuickReplies = (replies) => {
        if (!quickReplies) return;
        quickReplies.innerHTML = '';
        replies.forEach(reply => {
            const btn = document.createElement('button');
            btn.className = 'qr-btn';
            btn.textContent = reply.text;
            btn.onclick = () => {
                appendMessage('user', reply.text);
                handleAIResponse(reply.value);
            };
            quickReplies.appendChild(btn);
        });
    };

    // Mesajlaşma
    const sendMessage = () => {
        const text = aiInput.value.trim();
        if (!text) return;
        appendMessage('user', text);
        aiInput.value = '';
        handleAIResponse(text);
    };

    const handleAIResponse = (input) => {
        if (quickReplies) quickReplies.innerHTML = ''; // Yanıt gelirken butonları temizle

        // Yazıyor efekti
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message system typing';
        typingDiv.innerHTML = '<div class="dot"></div><div class="dot"></div><div class="dot"></div>';
        aiMessages.appendChild(typingDiv);
        aiMessages.scrollTop = aiMessages.scrollHeight;

        setTimeout(() => {
            typingDiv.remove();
            const response = generateAIContent(input);
            appendMessage('system', response);

            // Yanıttan sonra yeni seçenekler sun
            showQuickReplies([
                { text: "Diğer Haberler", value: "başka neler var?" },
                { text: "Teşekkürler", value: "teşekkürler" }
            ]);
        }, 1500);
    };

    const appendMessage = (type, text) => {
        if (!aiMessages) return;
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${type}`;
        msgDiv.textContent = text;
        aiMessages.appendChild(msgDiv);
        aiMessages.scrollTop = aiMessages.scrollHeight;
    };

    const generateAIContent = (input) => {
        const q = input.toLowerCase();
        if (q.includes('son dakika')) return "Şu an en sıcak gelişme: Döviz kurlarında yeni bir hareketlilik gözleniyor. Ekonomi sayfamızdan detayları takip edebilirsiniz.";
        if (q.includes('spor')) return "Spor dünyasında bugün: Derbi hazırlıkları tüm hızıyla sürüyor. Takımların son antrenman raporlarını analiz ettim.";
        if (q.includes('magazin')) return "Magazin gündemi: Melike Güner'in müjdeli haberi bugün sosyal medyada en çok konuşulan konu oldu.";
        if (q.includes('teşekkür')) return "Rica ederim! Ben her zaman buradayım. Keyifli okumalar!";
        return "Anladım. Size bu konuda en güncel haberleri özetleyebilirim veya kategoriler arasında geçiş yapmanıza yardımcı olabilirim.";
    };

    if (aiSend) aiSend.addEventListener('click', sendMessage);
    if (aiInput) aiInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });

    // --- GENEL ETKİLEŞİMLER ---

    // Haber Özet ve Etiket Üretimi Butonu
    const aiGenerateBtn = document.getElementById('ai-generate-btn');
    const aiSummaryBox = document.getElementById('ai-summary-box');
    const aiSummaryContent = document.getElementById('ai-summary-content');
    const aiTagsBox = document.getElementById('ai-tags-box');
    const aiTagsContent = document.getElementById('ai-tags-content');

    if (aiGenerateBtn) {
        aiGenerateBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            const qpSlug = new URLSearchParams(window.location.search).get('slug');
            const newsKey = typeof window.__newsDetailId !== 'undefined' && window.__newsDetailId !== null
                ? String(window.__newsDetailId)
                : qpSlug;
            if (!newsKey) return alert('Haber bulunamadı.');
            
            // a) Butonu "Yükleniyor..." durumuna al ve devre dışı bırak
            const originalBtnHtml = aiGenerateBtn.innerHTML;
            aiGenerateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Yükleniyor...';
            aiGenerateBtn.disabled = true;
            
            aiSummaryBox.classList.add('d-none');
            aiTagsBox.classList.add('d-none');
            aiSummaryContent.textContent = '';
            aiTagsContent.innerHTML = '';

            try {
                // b) & d) Eşzamanlı API istekleri
                const [summaryRes, tagsRes] = await Promise.all([
                    fetch(`http://localhost:3000/api/news/${encodeURIComponent(newsKey)}/summarize`, { method: 'POST' }),
                    fetch(`http://localhost:3000/api/news/${encodeURIComponent(newsKey)}/generate-tags`, { method: 'POST' })
                ]);

                const summaryData = await summaryRes.json();
                const tagsData = await tagsRes.json();

                if (!summaryRes.ok) throw new Error(summaryData.error || 'Özet üretilemedi.');
                if (!tagsRes.ok) throw new Error(tagsData.error || 'Etiket üretilemedi.');

                // c) Özeti göster
                if (summaryData.summary) {
                    aiSummaryContent.textContent = summaryData.summary;
                    aiSummaryBox.classList.remove('d-none');
                }

                // Etiketleri göster
                if (tagsData.tags && Array.isArray(tagsData.tags)) {
                    aiTagsContent.innerHTML = tagsData.tags.map(t => `<span class="badge bg-danger me-1">${t}</span>`).join('');
                    aiTagsBox.classList.remove('d-none');
                }
            } catch (err) {
                // e) Hata mesajı
                alert('AI işlemi sırasında hata oluştu: ' + err.message);
            } finally {
                aiGenerateBtn.innerHTML = originalBtnHtml;
                aiGenerateBtn.disabled = false;
            }
        });
    }

    // Sayfa Kaydırma Gölgesi
    const nav = document.querySelector('.navbar');
    window.addEventListener('scroll', () => {
        if (nav) {
            if (window.scrollY > 50) nav.classList.add('shadow-sm');
            else nav.classList.remove('shadow-sm');
        }
    });

    // Çıkış Yap
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", (e) => {
            e.preventDefault();
            localStorage.clear();
            alert("Başarıyla çıkış yapıldı");
            window.location.href = "index.html";
        });
    }
});

