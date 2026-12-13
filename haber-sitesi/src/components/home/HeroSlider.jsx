import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function HeroSlider({ slides = [] }) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (slides.length < 2) return undefined;
    const t = setInterval(() => setIdx((i) => (i + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, [slides.length]);

  if (!slides.length) return null;

  return (
    <section className="hero-slider" aria-label="Manşet">
      {slides.map((n, i) => (
        <Link
          key={n.id}
          to={`/haber/${n.id}`}
          className={`hero-slide ${i === idx ? 'active' : ''}`}
          aria-hidden={i !== idx}
        >
          <img src={n.image} alt="" loading={i === 0 ? 'eager' : 'lazy'} />
          <div className="hero-overlay">
            <span className="hero-cat">{n.category}</span>
            <h2 className="hero-title">{n.title}</h2>
          </div>
        </Link>
      ))}
      {slides.length > 1 && (
        <div className="hero-dots">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Slayt ${i + 1}`}
              className={i === idx ? 'active' : ''}
              onClick={(e) => {
                e.preventDefault();
                setIdx(i);
              }}
            />
          ))}
        </div>
      )}
    </section>
  );
}
