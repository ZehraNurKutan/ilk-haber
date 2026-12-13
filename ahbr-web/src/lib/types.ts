export type Category =
  | "Son Dakika"
  | "Gündem"
  | "Ekonomi"
  | "Dünya"
  | "Spor"
  | "Magazin"
  | "Teknoloji"
  | "Resmi İlan";

export type Arrow = "up" | "down";

export type BreakingItem = {
  id: string;
  title: string;
};

export type MarketItem = {
  key: "BIST" | "DOLAR" | "ALTIN" | "EURO" | "GUMUS" | "BITCOIN";
  label: string;
  value: string;
  changePercent: string;
  arrow: Arrow;
};

export type WeatherWidget = {
  city: string;
  tempC: number;
  status: string;
};

export type PrayerCountdown = {
  label: string;
  remaining: string;
};

export type NewsItem = {
  id: string;
  category: Category;
  title: string;
  summary: string;
  image: string;
  createdAt: string;
  location?: string;
};

export type Columnist = {
  id: string;
  name: string;
  image: string;
  articleTitle: string;
};

export type HeroSlide = {
  id: string;
  title: string;
  image: string;
  category: Category;
};

