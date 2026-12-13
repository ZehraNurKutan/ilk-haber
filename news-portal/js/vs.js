/* global React, ReactDOM */

(function () {
  const h = React.createElement;

  function cx(...parts) {
    return parts.filter(Boolean).join(" ");
  }

  function formatTime(d) {
    const dt = typeof d === "string" ? new Date(d) : d;
    return dt.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  }

  function clampText(text, maxLen) {
    if (!text) return "";
    if (text.length <= maxLen) return text;
    return text.slice(0, maxLen - 1).trimEnd() + "…";
  }

  function Badge({ tone, children }) {
    const base =
      "inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest";
    const styles =
      tone === "red"
        ? "bg-red-600/20 text-red-200 ring-1 ring-red-500/30"
        : "bg-sky-400/15 text-sky-100 ring-1 ring-sky-300/25";
    return h("span", { className: cx(base, styles) }, children);
  }

  function NewsCard({
    tone,
    item,
    variant,
  }) {
    const isHero = variant === "hero";
    const titleClass = isHero
      ? "text-[20px] sm:text-[24px] lg:text-[28px] font-black leading-tight tracking-tight"
      : "text-[14px] sm:text-[15px] font-extrabold leading-snug";

    const imgClass = isHero ? "h-[220px] sm:h-[260px] lg:h-[300px]" : "h-[110px] sm:h-[120px]";
    const glow =
      tone === "red"
        ? "shadow-neonRed ring-1 ring-red-500/25"
        : "shadow-neonBlue ring-1 ring-sky-300/20";

    const hoverTint =
      tone === "red"
        ? "group-hover:from-red-500/20 group-hover:via-red-500/10"
        : "group-hover:from-sky-400/18 group-hover:via-sky-400/10";

    return h(
      "article",
      {
        className: cx(
          "group relative overflow-hidden rounded-2xl bg-zinc-900/35 backdrop-blur-sm",
          "transition-transform duration-300 will-change-transform",
          "hover:-translate-y-0.5",
          glow
        ),
        role: "button",
        tabIndex: 0,
        onClick: () => alert(item.headline + "\n\n" + item.summary),
        onKeyDown: (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            alert(item.headline + "\n\n" + item.summary);
          }
        },
      },
      [
        h(
          "div",
          { key: "media", className: cx("relative", imgClass) },
          [
            h("img", {
              key: "img",
              className:
                "absolute inset-0 h-full w-full object-cover contrast-[1.08] saturate-[1.1] transition-transform duration-500 group-hover:scale-[1.04]",
              src: item.image,
              alt: item.headline,
              loading: "lazy",
            }),
            h("div", {
              key: "grad",
              className: cx(
                "absolute inset-0",
                "bg-gradient-to-t from-zinc-950/95 via-zinc-950/40 to-transparent"
              ),
            }),
            h("div", {
              key: "accent",
              className: cx(
                "absolute inset-0 opacity-90 transition-opacity duration-300",
                "bg-gradient-to-br from-transparent via-transparent to-zinc-950/20",
                hoverTint
              ),
            }),
            h(
              "div",
              {
                key: "top",
                className: "absolute left-4 top-4 flex items-center gap-2",
              },
              [
                h(Badge, { key: "badge", tone }, item.tag),
                h(
                  "span",
                  {
                    key: "time",
                    className:
                      "rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-bold tracking-wide text-white/80 ring-1 ring-white/10",
                  },
                  formatTime(item.date)
                ),
              ]
            ),
          ]
        ),
        h(
          "div",
          { key: "body", className: cx("relative p-4", isHero ? "sm:p-5" : "p-3.5") },
          [
            h(
              "h3",
              { key: "h", className: cx(titleClass, "text-white") },
              item.headline
            ),
            isHero
              ? h(
                  "p",
                  {
                    key: "p",
                    className:
                      "mt-2 text-[13px] sm:text-[14px] font-semibold leading-relaxed text-white/75",
                  },
                  clampText(item.summary, 140)
                )
              : null,
            h(
              "div",
              {
                key: "meta",
                className: "mt-3 flex items-center justify-between text-[11px] font-bold text-white/55",
              },
              [
                h("span", { key: "src", className: "truncate" }, item.sourceLabel),
                h(
                  "span",
                  {
                    key: "dot",
                    className: cx(
                      "inline-flex items-center gap-2",
                      tone === "red" ? "text-red-200/70" : "text-sky-100/70"
                    ),
                  },
                  [
                    h("span", {
                      key: "pulse",
                      className: cx(
                        "inline-block h-2 w-2 rounded-full animate-pulseGlow",
                        tone === "red" ? "bg-red-400" : "bg-sky-300"
                      ),
                    }),
                    "CANLI"
                  ]
                ),
              ]
            ),
          ]
        ),
      ]
    );
  }

  function Ticker({ tone, items }) {
    const band =
      tone === "red"
        ? "bg-gradient-to-r from-red-700/70 via-red-600/35 to-zinc-950/30"
        : "bg-gradient-to-r from-sky-500/60 via-sky-400/25 to-zinc-950/30";

    const label =
      tone === "red"
        ? "bg-red-600 text-white"
        : "bg-sky-500 text-white";

    const dot = tone === "red" ? "bg-red-300" : "bg-sky-200";

    // Duplicate for seamless loop
    const loop = items.concat(items);

    return h(
      "div",
      { className: cx("absolute inset-x-0 bottom-0", band, "backdrop-blur-md") },
      h(
        "div",
        { className: "flex h-11 items-center gap-3 overflow-hidden" },
        [
          h(
            "div",
            {
              key: "label",
              className: cx(
                "h-11 px-4 flex items-center gap-2",
                "text-[12px] font-black tracking-widest uppercase",
                label
              ),
            },
            [
              h("span", { key: "dot", className: cx("h-2 w-2 rounded-full", dot) }),
              "SON DAKİKA"
            ]
          ),
          h(
            "div",
            { key: "wrap", className: "relative flex-1 overflow-hidden no-scrollbar" },
            h(
              "div",
              {
                className: "flex w-[200%] gap-10 whitespace-nowrap pr-10 animate-ticker",
              },
              loop.map((t, i) =>
                h(
                  "button",
                  {
                    key: i,
                    className:
                      "text-left text-[13px] font-extrabold text-white/85 hover:text-white transition-colors",
                    onClick: () => alert(t),
                    title: t,
                  },
                  t
                )
              )
            )
          ),
        ]
      )
    );
  }

  function Panel({ tone, title, subtitle, hero, grid, tickerItems }) {
    const baseBg =
      tone === "red"
        ? "from-zinc-950 via-zinc-950 to-red-950/35"
        : "from-zinc-950 via-zinc-950 to-sky-950/35";

    const border =
      tone === "red" ? "border-red-500/25" : "border-sky-300/20";

    const headerGlow =
      tone === "red"
        ? "bg-gradient-to-r from-red-600/20 via-red-500/5 to-transparent"
        : "bg-gradient-to-r from-sky-400/18 via-sky-400/6 to-transparent";

    const titleColor = tone === "red" ? "text-red-200" : "text-sky-100";

    return h(
      "section",
      {
        className: cx(
          "relative h-full overflow-hidden",
          "bg-gradient-to-b",
          baseBg,
          "border",
          border
        ),
      },
      [
        h("div", { key: "grain", className: "absolute inset-0 grain" }),
        h(
          "div",
          { key: "inner", className: "relative flex h-full flex-col pb-11" },
          [
            h(
              "header",
              { key: "head", className: "px-5 pt-5" },
              [
                h(
                  "div",
                  {
                    key: "cap",
                    className: cx(
                      "rounded-2xl border border-white/10 px-4 py-3",
                      "bg-zinc-950/35 backdrop-blur-md",
                      headerGlow
                    ),
                  },
                  [
                    h(
                      "div",
                      { key: "row", className: "flex items-start justify-between gap-4" },
                      [
                        h("div", { key: "left" }, [
                          h(
                            "div",
                            {
                              key: "title",
                              className: cx(
                                "text-[14px] font-extrabold uppercase tracking-[0.28em]",
                                titleColor
                              ),
                            },
                            title
                          ),
                          h(
                            "div",
                            {
                              key: "sub",
                              className: "mt-1 text-[12px] font-semibold text-white/70",
                            },
                            subtitle
                          ),
                        ]),
                        h(
                          "div",
                          {
                            key: "right",
                            className:
                              "hidden sm:flex items-center gap-2 text-[11px] font-bold text-white/60",
                          },
                          [
                            h("span", { key: "chip1", className: "rounded-full bg-white/5 px-3 py-1 ring-1 ring-white/10" }, "GÜNCEL"),
                            h("span", { key: "chip2", className: "rounded-full bg-white/5 px-3 py-1 ring-1 ring-white/10" }, "MANŞET"),
                          ]
                        ),
                      ]
                    ),
                  ]
                ),
              ]
            ),

            h(
              "main",
              { key: "main", className: "flex-1 px-5 pb-6 pt-4" },
              [
                h(NewsCard, { key: "hero", tone, item: hero, variant: "hero" }),
                h(
                  "div",
                  { key: "grid", className: "mt-4 grid grid-cols-2 gap-3" },
                  grid.map((it) => h(NewsCard, { key: it.id, tone, item: it, variant: "small" }))
                ),
              ]
            ),
          ]
        ),
        h(Ticker, { key: "ticker", tone, items: tickerItems }),
      ]
    );
  }

  function VsDivider() {
    return h(
      "div",
      {
        className:
          "relative z-20 flex w-[88px] min-w-[88px] flex-col items-center justify-center",
      },
      [
        h("div", {
          key: "line",
          className:
            "absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-white/25 to-transparent",
        }),
        h(
          "div",
          {
            key: "badge",
            className:
              "rounded-3xl bg-zinc-950/70 px-4 py-3 ring-1 ring-white/15 shadow-[0_20px_80px_rgba(0,0,0,.65)] backdrop-blur-md",
          },
          [
            h(
              "div",
              {
                className:
                  "text-center text-[26px] font-black tracking-tight leading-none",
              },
              "VS"
            ),
            h(
              "div",
              {
                className:
                  "mt-1 text-center text-[10px] font-extrabold tracking-[0.26em] text-white/55",
              },
              "KARŞI"
            ),
          ]
        ),
        h(
          "div",
          {
            key: "sparks",
            className:
              "absolute -z-10 h-72 w-72 rounded-full bg-gradient-to-r from-red-500/15 via-white/8 to-sky-400/15 blur-3xl",
          },
          null
        ),
      ]
    );
  }

  function App() {
    const sourceA = {
      label: "Kaynak A",
      subtitle: "Kırmızı-siyah — agresif manşet dili",
      tone: "red",
      hero: {
        id: "a-hero",
        sourceLabel: "Kaynak A • Ankara",
        tag: "Gündem",
        date: new Date(),
        image: "https://picsum.photos/seed/vsAhero/1400/900",
        headline: "Son dakika: Meclis’te kritik görüşme… Kuliste tansiyon yükseldi!",
        summary:
          "Görüşmenin perde arkasında iki ayrı senaryo konuşuluyor. Kuliste isimler netleşirken, gözler açıklanacak kararda.",
      },
      grid: [
        {
          id: "a-1",
          sourceLabel: "Kaynak A • İstanbul",
          tag: "Ekonomi",
          date: new Date(Date.now() - 18 * 60 * 1000),
          image: "https://picsum.photos/seed/vsA1/900/700",
          headline: "Dolar/TL’de sert hareket: Piyasada flaş iddia",
          summary: "Kısa özet",
        },
        {
          id: "a-2",
          sourceLabel: "Kaynak A • İzmir",
          tag: "Spor",
          date: new Date(Date.now() - 44 * 60 * 1000),
          image: "https://picsum.photos/seed/vsA2/900/700",
          headline: "Derbide kırmızı kart krizi: VAR kararına tepki yağdı",
          summary: "Kısa özet",
        },
        {
          id: "a-3",
          sourceLabel: "Kaynak A • Bursa",
          tag: "Dünya",
          date: new Date(Date.now() - 72 * 60 * 1000),
          image: "https://picsum.photos/seed/vsA3/900/700",
          headline: "Zirvede gerilim: Masadan sert mesajlar çıktı",
          summary: "Kısa özet",
        },
        {
          id: "a-4",
          sourceLabel: "Kaynak A • Adana",
          tag: "Teknoloji",
          date: new Date(Date.now() - 95 * 60 * 1000),
          image: "https://picsum.photos/seed/vsA4/900/700",
          headline: "Yapay zekâ hamlesi: Yeni düzenleme kapıda",
          summary: "Kısa özet",
        },
      ],
      ticker: [
        "Asgari ücret için yeni senaryo: Kuliste konuşulan rakam",
        "AFAD’dan peş peşe uyarı: Sağanak ve fırtına bekleniyor",
        "Emeklilikte kritik başlık: Tarih netleşiyor mu?",
        "Borsa gün sonu: Sert dalga sonrası toparlanma sinyali",
        "Sınır hattında hareketlilik: Açıklama bekleniyor",
      ],
    };

    const sourceB = {
      label: "Kaynak B",
      subtitle: "Mavi-beyaz — sakin, veri odaklı ton",
      tone: "blue",
      hero: {
        id: "b-hero",
        sourceLabel: "Kaynak B • Ankara",
        tag: "Analiz",
        date: new Date(),
        image: "https://picsum.photos/seed/vsBhero/1400/900",
        headline: "Günün özeti: Görüşmenin olası sonuçları ve takvim etkisi",
        summary:
          "Piyasa beklentileri, siyasi ajanda ve uluslararası takvim bir arada değerlendirildi. Öne çıkan başlıklar ve risk haritası.",
      },
      grid: [
        {
          id: "b-1",
          sourceLabel: "Kaynak B • İstanbul",
          tag: "Ekonomi",
          date: new Date(Date.now() - 22 * 60 * 1000),
          image: "https://picsum.photos/seed/vsB1/900/700",
          headline: "Kur ve enflasyon: Haftalık görünümde 3 kritik gösterge",
          summary: "Kısa özet",
        },
        {
          id: "b-2",
          sourceLabel: "Kaynak B • Londra",
          tag: "Dünya",
          date: new Date(Date.now() - 53 * 60 * 1000),
          image: "https://picsum.photos/seed/vsB2/900/700",
          headline: "Diplomaside yeni temas: Resmî kaynaklar ne diyor?",
          summary: "Kısa özet",
        },
        {
          id: "b-3",
          sourceLabel: "Kaynak B • Ankara",
          tag: "Sağlık",
          date: new Date(Date.now() - 79 * 60 * 1000),
          image: "https://picsum.photos/seed/vsB3/900/700",
          headline: "Uzmanlar açıkladı: Mevsim geçişinde en sık 5 hata",
          summary: "Kısa özet",
        },
        {
          id: "b-4",
          sourceLabel: "Kaynak B • Eskişehir",
          tag: "Bilim",
          date: new Date(Date.now() - 110 * 60 * 1000),
          image: "https://picsum.photos/seed/vsB4/900/700",
          headline: "Yeni araştırma: Yapay zekâ destekli eğitim modeli sonuç verdi",
          summary: "Kısa özet",
        },
      ],
      ticker: [
        "Veri seti güncellendi: Piyasa beklentileri tablosu yayımlandı",
        "Resmî açıklama: Takvim ve süreç yönetimi netleşiyor",
        "Ulaşımda düzenleme: Hat bazlı değişiklik listesi duyuruldu",
        "Bölgesel hava: Sıcaklıklar kademeli düşüyor",
        "Spor gündemi: Haftanın programı ve sakatlık raporu",
      ],
    };

    return h(
      "div",
      {
        className:
          "min-h-screen bg-[radial-gradient(1200px_700px_at_50%_-10%,rgba(255,255,255,.08),transparent_60%),radial-gradient(900px_500px_at_15%_35%,rgba(239,68,68,.13),transparent_65%),radial-gradient(900px_500px_at_85%_35%,rgba(56,189,248,.12),transparent_60%)]",
      },
      [
        h(
          "div",
          { key: "top", className: "mx-auto max-w-[1400px] px-4 pt-6" },
          h(
            "div",
            {
              className:
                "flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-zinc-950/35 px-4 py-3 backdrop-blur-md",
            },
            [
              h("div", { key: "brand" }, [
                h(
                  "div",
                  { className: "text-[12px] font-extrabold tracking-[0.34em] text-white/55" },
                  "HABER"
                ),
                h(
                  "div",
                  { className: "text-[18px] sm:text-[20px] font-black tracking-tight" },
                  "VS Karşılaştırma"
                ),
              ]),
              h(
                "div",
                {
                  key: "hint",
                  className: "text-[11px] font-bold text-white/55 text-right",
                },
                "Kartlara tıkla → mini özet"
              ),
            ]
          )
        ),

        h(
          "div",
          {
            key: "stage",
            className:
              "mx-auto max-w-[1400px] px-4 pb-8 pt-5",
          },
          h(
            "div",
            {
              className:
                "relative grid h-[calc(100vh-140px)] min-h-[760px] grid-cols-1 overflow-hidden rounded-3xl border border-white/10 bg-zinc-950/25 shadow-[0_50px_160px_rgba(0,0,0,.75)] backdrop-blur-md lg:grid-cols-[1fr_auto_1fr]",
            },
            [
              h(Panel, {
                key: "a",
                tone: sourceA.tone,
                title: sourceA.label,
                subtitle: sourceA.subtitle,
                hero: sourceA.hero,
                grid: sourceA.grid,
                tickerItems: sourceA.ticker,
              }),

              h(
                "div",
                { key: "dividerWrap", className: "hidden lg:block" },
                h(VsDivider)
              ),

              h(Panel, {
                key: "b",
                tone: sourceB.tone,
                title: sourceB.label,
                subtitle: sourceB.subtitle,
                hero: sourceB.hero,
                grid: sourceB.grid,
                tickerItems: sourceB.ticker,
              }),

              // Mobile VS badge overlay
              h(
                "div",
                {
                  key: "mobileVs",
                  className:
                    "pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2 lg:hidden",
                },
                h(
                  "div",
                  {
                    className:
                      "pointer-events-none rounded-2xl bg-zinc-950/70 px-4 py-2 text-[14px] font-black tracking-tight ring-1 ring-white/15 backdrop-blur-md",
                  },
                  "VS"
                )
              ),
            ]
          )
        ),
      ]
    );
  }

  const rootEl = document.getElementById("root");
  ReactDOM.createRoot(rootEl).render(h(App));
})();

