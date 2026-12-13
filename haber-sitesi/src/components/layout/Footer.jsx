import { Link } from 'react-router-dom';
import { BRAND, NAV_CATEGORIES } from '../../config/constants';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <div className="footer-brand">{BRAND.name}</div>
          <p>{BRAND.tagline}</p>
        </div>
        <div className="footer-links">
          <h4>Kategoriler</h4>
          <ul>
            {NAV_CATEGORIES.slice(0, 6).map((c) => (
              <li key={c.slug}>
                <Link to={`/kategori/${c.slug}`}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="footer-links">
          <h4>Kurumsal</h4>
          <ul>
            <li>
              <Link to="/hakkimizda">Hakkımızda</Link>
            </li>
            <li>
              <Link to="/iletisim">İletişim</Link>
            </li>
            <li>
              <Link to="/admin">Yönetim</Link>
            </li>
          </ul>
        </div>
        <div className="footer-social">
          <h4>Sosyal Medya</h4>
          <div className="social-icons">
            <a href="https://twitter.com" target="_blank" rel="noreferrer" aria-label="X">
              X
            </a>
            <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook">
              f
            </a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">
              in
            </a>
            <a href="https://youtube.com" target="_blank" rel="noreferrer" aria-label="YouTube">
              ▶
            </a>
          </div>
        </div>
      </div>
      <p className="footer-copy">
        © {year} {BRAND.name}. Tüm hakları saklıdır.
      </p>
    </footer>
  );
}
