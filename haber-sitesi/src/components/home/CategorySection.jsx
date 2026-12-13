import { Link } from 'react-router-dom';
import NewsCard from '../news/NewsCard';

export default function CategorySection({ slug, name, items = [] }) {
  if (!items.length) return null;

  return (
    <section className="category-section">
      <div className="category-header">
        <h2>{name}</h2>
        <Link to={`/kategori/${slug}`}>Tümünü gör →</Link>
      </div>
      <div className="news-grid">
        {items.map((n) => (
          <NewsCard key={n.id} article={n} />
        ))}
      </div>
    </section>
  );
}
