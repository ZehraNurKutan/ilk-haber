import { Link } from 'react-router-dom';

export default function Ticker({ items = [] }) {
  if (!items.length) {
    return (
      <div className="ah-ticker">
        <div className="ah-ticker-inner">
          <span className="ah-ticker-label">SON DAKİKA</span>
          <span className="ticker-item">Henüz haber yok</span>
        </div>
      </div>
    );
  }
  const chunk = items.map((n) => (
    <Link key={n.slug || n.id} to={`/haber/${n.id}`} className="ticker-item news-card-link">
      {n.title}
    </Link>
  ));
  return (
    <div className="ah-ticker">
      <div className="ah-ticker-inner">
        <span className="ah-ticker-dot" aria-hidden="true" />
        <span className="ah-ticker-label">SON DAKİKA</span>
        <div className="ah-ticker-track">
          <div className="ah-ticker-marquee">
            {chunk}
            {chunk}
          </div>
        </div>
      </div>
    </div>
  );
}
