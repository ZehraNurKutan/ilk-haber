import { useState } from 'react';
import { Link } from 'react-router-dom';
import { newsList } from '../api/newsApi';
import { normalizeArticle } from '../utils/news';
import NewsImage from './NewsImage';

const FIXED_NAV = [
  ['SON DAKİKA', 'son-dakika'],
  ['GÜNDEM', 'gundem'],
  ['EKONOMİ', 'ekonomi'],
  ['DÜNYA', 'dunya'],
  ['SPOR', 'spor'],
];

export default function Header({ categories = [], goldLabel }) {
  const [navOpen, setNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const slugSeen = { gundem: 1, ekonomi: 1, dunya: 1, spor: 1 };
  const extraCats = categories.filter((c) => {
    const slug = c.slug || c.name;
    if (slugSeen[slug]) return false;
    slugSeen[slug] = 1;
    return true;
  });

  async function onSearchInput(term) {
    setSearchTerm(term);
    if (!term.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const data = await newsList({ search: term, limit: 8 });
      setSearchResults((data.items || []).map(normalizeArticle).filter(Boolean));
    } catch {
      setSearchResults([]);
    }
  }

  return (
    <header className={`ah-header${navOpen ? ' nav-open' : ''}`}>
      <div className="ah-header-inner">
        <Link to="/" className="ah-logo ah-logo--ilkhaber" onClick={() => setNavOpen(false)}>
          <span className="ah-logo-a">İlk</span>
          <span className="ah-logo-rest">Haber</span>
        </Link>

        <nav className={`ah-main-nav nav-menu${navOpen ? ' acik' : ' kapali'}`} aria-label="Ana menü">
          {FIXED_NAV.map(([label, slug]) => (
            <Link
              key={slug}
              to={slug === 'gundem' ? '/' : `/kategori/${slug}`}
              className="nav-btn"
              onClick={() => setNavOpen(false)}
            >
              {label}
            </Link>
          ))}
          {extraCats.map((c) => (
            <Link
              key={c.slug || c.id}
              to={`/kategori/${c.slug}`}
              className="nav-btn"
              onClick={() => setNavOpen(false)}
            >
              {(c.name || c.slug).toUpperCase()}
            </Link>
          ))}
          <Link to="/admin" className="nav-btn nav-admin" onClick={() => setNavOpen(false)}>
            Admin
          </Link>
        </nav>

        <div className="ah-header-end">
          <div className="ah-header-tools">
            {goldLabel && (
              <span className="ah-gold-pill" dangerouslySetInnerHTML={{ __html: goldLabel }} />
            )}
            <span className="ah-weather-pill" aria-hidden="true">
              <span className="ah-w-icon">☁</span>
              <span>22°C</span>
            </span>
            <button
              type="button"
              className="ah-icon-btn ah-search-open"
              aria-label="Ara"
              onClick={() => setSearchOpen((v) => !v)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
            </button>
          </div>
          <button
            type="button"
            className="ah-menu-toggle hamburger"
            aria-label="Menü"
            aria-expanded={navOpen}
            onClick={() => setNavOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="ah-search-panel">
          <div className="ah-search-panel-inner">
            <label className="ah-search-field">
              <input
                type="search"
                placeholder="Haberlerde ara…"
                value={searchTerm}
                onChange={(e) => onSearchInput(e.target.value)}
                autoComplete="off"
              />
            </label>
            <button type="button" className="ah-icon-btn" onClick={() => setSearchOpen(false)} aria-label="Kapat">
              ✕
            </button>
          </div>
          {searchResults.length > 0 && (
            <div className="search-dd open">
              {searchResults.map((n) => (
                <Link
                  key={n.id || n.slug}
                  to={`/haber/${n.id}`}
                  className="search-res news-card-link"
                  onClick={() => setSearchOpen(false)}
                >
                  <NewsImage src={n.image} />
                  <div>
                    <small>{n.category}</small>
                    <span>{n.title}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </header>
  );
}


