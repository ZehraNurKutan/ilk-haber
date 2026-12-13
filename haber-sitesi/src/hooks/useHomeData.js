import { useState, useEffect } from 'react';
import { fetchNewsList } from '../api/news';
import { NAV_CATEGORIES } from '../config/constants';
import { hasImage } from '../utils/format';

export function useHomeData() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [heroSlides, setHeroSlides] = useState([]);
  const [tickerItems, setTickerItems] = useState([]);
  const [midNews, setMidNews] = useState([]);
  const [sections, setSections] = useState([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const { items: all } = await fetchNewsList({ limit: 120 });
        if (cancelled) return;

        const featured = all.filter((n) => n.isFeatured);
        const withImg = all.filter(hasImage);
        const heroPool = featured.length ? featured : withImg.length ? withImg : all;
        setHeroSlides(heroPool.slice(0, 6));
        setTickerItems(all.slice(0, 20).map((n) => n.title));
        setMidNews(all.slice(0, 3));

        const sectionData = await Promise.all(
          NAV_CATEGORIES.map(async (cat) => {
            try {
              const { items } = await fetchNewsList({ category: cat.slug, limit: 6 });
              return { ...cat, items: items.length ? items : all.filter((n) => n.categorySlug === cat.slug).slice(0, 6) };
            } catch {
              return { ...cat, items: all.filter((n) => n.categorySlug === cat.slug).slice(0, 6) };
            }
          })
        );
        if (!cancelled) setSections(sectionData.filter((s) => s.items.length > 0));
      } catch (e) {
        if (!cancelled) setError(e.message || 'Veriler yüklenemedi');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { loading, error, heroSlides, tickerItems, midNews, sections };
}
