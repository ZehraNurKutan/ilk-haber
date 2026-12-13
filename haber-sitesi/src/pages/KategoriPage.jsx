import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { fetchNewsList } from '../api/news';
import { NAV_CATEGORIES } from '../config/constants';
import NewsCard from '../components/news/NewsCard';

export default function KategoriPage() {
  const { slug } = useParams();
  const cat = NAV_CATEGORIES.find((c) => c.slug === slug);
  const title = cat?.name || slug?.replace(/-/g, ' ') || 'Kategori';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchNewsList({ category: slug, limit: 40 })
      .then(({ items: list }) => {
        if (!cancelled) setItems(list);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return (
    <>
      <h1 style={{ color: 'var(--ilk-red)', textTransform: 'uppercase' }}>{title}</h1>
      {loading && <div className="loading-block">Yükleniyor…</div>}
      {error && <div className="error-block">{error}</div>}
      {!loading && !error && (
        <div className="news-grid">
          {items.map((n) => (
            <NewsCard key={n.id} article={n} />
          ))}
        </div>
      )}
      {!loading && !error && !items.length && (
        <p>Bu kategoride haber bulunamadı.</p>
      )}
    </>
  );
}
