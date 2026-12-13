import type {
  BreakingItem,
  Columnist,
  HeroSlide,
  MarketItem,
  NewsItem,
  PrayerCountdown,
  WeatherWidget,
} from "@/lib/types";

const nowIso = () => new Date().toISOString();

export const breakingNews: BreakingItem[] = [
  { id: "bn-1", title: "Gökhan Böcek'in etkin pişmanlık ifadesi yayınlandı" },
  { id: "bn-2", title: "Sağlık Bakanlığı'ndan hantavirüs açıklaması" },
  { id: "bn-3", title: "F-35'ten uzaklaşan İspanya gözünü KAAN'a çevirdi" },
  { id: "bn-4", title: "Merkez Bankası rezervleri 165,5 milyar dolar oldu" },
  { id: "bn-5", title: "Trump'tan AB'ye tarife ültimatomundan açıklama" },
  { id: "bn-6", title: "Ümitcan Uygun'a 15 yıla kadar hapis talebi" },
  { id: "bn-7", title: "Kırmızı bültenle aranan 11 ülkeden 48 suçlu Türkiye'de" },
];

export const markets: MarketItem[] = [
  { key: "BIST", label: "BİST", value: "15.128", changePercent: "%0,58", arrow: "up" },
  { key: "DOLAR", label: "DOLAR", value: "45,36", changePercent: "%0,27", arrow: "up" },
  { key: "ALTIN", label: "ALTIN", value: "6.889", changePercent: "%1,08", arrow: "up" },
  { key: "EURO", label: "EURO", value: "53,45", changePercent: "%0,42", arrow: "up" },
  { key: "GUMUS", label: "GÜMÜŞ", value: "117,8", changePercent: "%3,30", arrow: "up" },
  { key: "BITCOIN", label: "BİTCOİN", value: "$80.070", changePercent: "%0,01", arrow: "up" },
];

export const weather: WeatherWidget = {
  city: "ANKARA",
  tempC: 22,
  status: "Parçalı Bulutlu",
};

export const prayer: PrayerCountdown = {
  label: "Namaz Vakti Akşam",
  remaining: "01:10:17",
};

export const heroSlides: HeroSlide[] = Array.from({ length: 21 }).map((_, i) => {
  const n = i + 1;
  const cat = (["Gündem", "Ekonomi", "Dünya", "Spor"] as const)[i % 4];
  const firstFour = [
    "GEMİDEKİ TEK DOKTOR DEHŞETİ ANLATTI — ÖLÜM YOLCULUĞUNDA HANTAVİRÜS KABUSU",
    "\"AĞBABA BENDEN 1 MİLYON EURO İSTEDİ\"",
    "F-35'TEN UZAKLAŞAN İSPANYA — GÖZÜNÜ KAAN'A ÇEVİRDİ",
    "MERKEZ BANKASI REZERVLERİ — 165,5 MİLYAR DOLARA ULAŞTI",
  ];
  return {
    id: `hs-${n}`,
    category: cat,
    title:
      n <= 4
        ? firstFour[n - 1]
        : n % 3 === 0
          ? `Kritik gelişme: ${cat} gündeminde ${n}. başlıkta sıcak detaylar`
          : `Son dakika analizi: ${cat} cephesinde ${n}. flaş hamle`,
    image: `https://picsum.photos/seed/ahbr-hero-${n}/1400/900`,
  };
});

const mkNews = (category: NewsItem["category"], n: number): NewsItem => ({
  id: `${category}-${n}`.toLowerCase().replaceAll(" ", "-").replaceAll("ü", "u").replaceAll("ğ", "g").replaceAll("ö", "o").replaceAll("ç", "c").replaceAll("ş", "s").replaceAll("ı", "i"),
  category,
  title:
    category === "Ekonomi"
      ? `Piyasada ${n}. kritik veri: kur, enflasyon ve beklenti dengesi değişiyor`
      : category === "Dünya"
        ? `Zirvede ${n}. başlık: diplomasi trafiği hızlandı, yeni mesajlar geldi`
        : category === "Spor"
          ? `Haftanın ${n}. maçı: sakatlık raporu ve muhtemel 11 netleşiyor`
          : `Gündemde ${n}. sıcak gelişme: kulisler hareketli, gözler karar anında`,
  summary:
    "Kısa özet: Konunun arka planı ve olası etkileri değerlendirildi. Yeni bilgiler geldikçe haber güncellenecek.",
  image: `https://picsum.photos/seed/ahbr-${category}-${n}/900/650`,
  createdAt: nowIso(),
  location: n % 2 === 0 ? "Ankara" : "İstanbul",
});

export const categoryNews: Record<"Gündem" | "Ekonomi" | "Dünya" | "Spor", NewsItem[]> = {
  "Gündem": Array.from({ length: 9 }).map((_, i) => mkNews("Gündem", i + 1)),
  "Ekonomi": Array.from({ length: 9 }).map((_, i) => mkNews("Ekonomi", i + 1)),
  "Dünya": Array.from({ length: 9 }).map((_, i) => mkNews("Dünya", i + 1)),
  "Spor": Array.from({ length: 9 }).map((_, i) => mkNews("Spor", i + 1)),
};

export const liveTv = {
  title: "a HBR CANLI",
  url: "https://www.youtube-nocookie.com/embed/5qap5aO4i9A?autoplay=0&mute=1",
};

export const heroBreaking = {
  label: "SON DAKİKA",
  title: "İRAN BAYRAKLI 2 BOŞ PETROL TANKERİ VURULDU",
};

export const columnists: Columnist[] = [
  {
    id: "c-1",
    name: "Ahmet Hakan",
    image: "https://picsum.photos/seed/col-1/160/160",
    articleTitle: "Siyasette yeni rüzgârlar: üç senaryo masada",
  },
  {
    id: "c-2",
    name: "Ayşe Arman",
    image: "https://picsum.photos/seed/col-2/160/160",
    articleTitle: "Hayatın içinden: şehirde küçük mutluluklar",
  },
  {
    id: "c-3",
    name: "Fatih Altaylı",
    image: "https://picsum.photos/seed/col-3/160/160",
    articleTitle: "Ekonomide beklenen adımlar: risk haritası güncellendi",
  },
  {
    id: "c-4",
    name: "İsmail Saymaz",
    image: "https://picsum.photos/seed/col-4/160/160",
    articleTitle: "Adaletin terazisi: yeni dosyada kritik detay",
  },
  {
    id: "c-5",
    name: "Cüneyt Özdemir",
    image: "https://picsum.photos/seed/col-5/160/160",
    articleTitle: "Dijitalleşen medya: algoritmaların yeni etkisi",
  },
  {
    id: "c-6",
    name: "Murat Bardakçı",
    image: "https://picsum.photos/seed/col-6/160/160",
    articleTitle: "Geçmişin izleri: tarihten bugüne dersler",
  },
  {
    id: "c-7",
    name: "Yılmaz Özdil",
    image: "https://picsum.photos/seed/col-7/160/160",
    articleTitle: "Tarihin tekerrürü mü? yeni dönemin şifreleri",
  },
  {
    id: "c-8",
    name: "Ertuğrul Özkök",
    image: "https://picsum.photos/seed/col-8/160/160",
    articleTitle: "Değişen dünya düzeni: yeni dengeler ve fırsatlar",
  },
];

