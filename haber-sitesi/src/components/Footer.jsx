import { Link } from 'react-router-dom';
import { API_ORIGIN } from '../api/newsApi';

export default function Footer({ categories = [] }) {
  const year = new Date().getFullYear();
  return (
    <footer className="ah-footer">
      <div className="ah-container">
        <div className="ah-footer-follow">
          <span>Bizi takip edin</span>
        </div>
        <div className="ah-footer-cols">
          <div className="ah-footer-col">
            <h4>Kurumsal</h4>
            <Link to="/hakkimizda">Hakkımızda</Link>
            <Link to="/iletisim">İletişim / Künye</Link>
          </div>
          <div className="ah-footer-col">
            <h4>Kategoriler</h4>
            {categories.map((c) => (
              <Link key={c.slug || c.id} to={`/kategori/${c.slug}`}>
                {c.name || c.slug}
              </Link>
            ))}
          </div>
        </div>
        <div className="ah-footer-copy">
          © {year} İlk Haber — Haber içerikleri <strong>{API_ORIGIN}/api</strong> üzerinden yüklenir.
        </div>
      </div>
    </footer>
  );
}

