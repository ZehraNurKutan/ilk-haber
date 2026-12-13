import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { BRAND, NAV_CATEGORIES } from '../../config/constants';

export default function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="site-logo" onClick={() => setOpen(false)}>
          {BRAND.name}
          <span>.com</span>
        </Link>
        <button
          type="button"
          className="nav-toggle"
          aria-label="Menü"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          ☰
        </button>
        <nav className={`main-nav ${open ? 'open' : ''}`} aria-label="Kategoriler">
          {NAV_CATEGORIES.map((c) => (
            <NavLink
              key={c.slug}
              to={`/kategori/${c.slug}`}
              onClick={() => setOpen(false)}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
            >
              {c.name}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
