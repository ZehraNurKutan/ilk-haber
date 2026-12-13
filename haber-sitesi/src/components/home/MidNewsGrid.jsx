import NewsCard from '../news/NewsCard';

export default function MidNewsGrid({ items = [] }) {
  if (!items.length) return null;
  return (
    <section className="mid-grid" aria-label="Öne çıkan haberler">
      {items.map((n) => (
        <NewsCard key={n.id} article={n} compact />
      ))}
    </section>
  );
}
