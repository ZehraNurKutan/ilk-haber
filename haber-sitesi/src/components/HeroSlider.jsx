import { useEffect, useState } from 'react';
import NewsCardLink from './NewsCardLink';
import NewsImage from './NewsImage';
import AiOzetButton from './AiOzetButton';
import { formatNewsDate } from '../utils/news';

function splitHeadline(title) {
  const t = String(title || '').trim();
  const dot = t.indexOf('.');
  if (dot > 20 && dot < t.length - 15) {
    return { main: t.slice(0, dot + 1).trim(), sub: t.slice(dot + 1).trim() };
  }
  return { main: t, sub: '' };
}

export default function HeroSlider({ featured = [], pool = [] }) {
  const [idx, setIdx] = useState(0);
  const withImg = [...featured, ...pool.filter((n) => n.imageRaw?.startsWith('http'))];
  const hero = (withImg.length ? withImg : pool).slice(0, 5);
  const side = pool.filter((n) => !hero.find((h) => h.slug === n.slug)).slice(0, 4);

  useEffect(() => {
    if (hero.length < 2) return undefined;
    const t = setInterval(() => setIdx((i) => (i + 1) % hero.length), 5500);
    return () => clearInterval(t);
  }, [hero.length]);

  if (!hero.length) {
    return <p className="text-muted px-3">Manşet haber yok</p>;
  }

  const sp = splitHeadline(hero[idx].title);

  return (
    <div className="ah-hero">
      <div className="ah-hero-slider">
        <div className="ah-slider-shell">
          <div className="slider-root">
            {hero.map((n, i) => (
              <article key={n.id || n.slug} className={`slide ${i === idx ? 'active' : ''}`}>
                <NewsCardLink article={n} className="slide-card-link">
                  <NewsImage src={n.image} />
                  <div className="slide-body">
                    <div className="slide-kicker">{n.category || 'Haber'}</div>
                    <h2 className="slide-title-main">{sp.main}</h2>
                    {sp.sub && <p className="slide-title-accent">{sp.sub}</p>}
                    <div className="slide-extras">
                      <span className="slide-src">{n.sourceName || '—'}</span>
                      <time className="slide-time">{formatNewsDate(n.date)}</time>
                    </div>
                  </div>
                </NewsCardLink>
                <AiOzetButton article={n} />
              </article>
            ))}
          </div>
          <div className="hero-nav ah-slider-arrows">
            <button type="button" onClick={() => setIdx((i) => (i - 1 + hero.length) % hero.length)} aria-label="Önceki">‹</button>
            <button type="button" onClick={() => setIdx((i) => (i + 1) % hero.length)} aria-label="Sonraki">›</button>
          </div>
          <div className="hero-dots ah-slider-dots">
            {hero.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`h-dot ${i === idx ? 'active' : ''}`}
                onClick={() => setIdx(i)}
                aria-label={`Slayt ${i + 1}`}
              >
                {i === idx ? String(i + 1) : ''}
              </button>
            ))}
          </div>
        </div>
      </div>
      <aside className="ah-hero-rail">
        {side.map((n) => (
          <article key={n.id || n.slug} className="ah-rail-card">
            <NewsCardLink article={n}>
              <div className="ah-rail-card-img">
                <NewsImage src={n.image} lazy />
              </div>
              <div className="ah-rail-card-title">{n.title}</div>
              <div className="ah-rail-meta">
                {n.sourceName} · {formatNewsDate(n.date)}
              </div>
            </NewsCardLink>
            <AiOzetButton article={n} />
          </article>
        ))}
      </aside>
    </div>
  );
}
