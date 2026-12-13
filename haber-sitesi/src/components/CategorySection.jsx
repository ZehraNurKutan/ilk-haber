import { Link } from 'react-router-dom';
import NewsCardLink from './NewsCardLink';
import NewsImage from './NewsImage';
import AiOzetButton from './AiOzetButton';

export default function CategorySection({ slug, name, items }) {
  if (!items || items.length < 9) return null;
  const a0 = items[0];
  const sub4 = items.slice(1, 5);
  const row4 = items.slice(5, 9);
  const displayName = (name || slug).toUpperCase();

  return (
    <section className="section-wrap" data-category={slug} id={`sec-${slug}`}>
      <header className="sec-head">
        <h2>{displayName}</h2>
        <span className="ah-bars-anim sec-bars" aria-hidden="true">
          <i /><i /><i /><i />
        </span>
        <span className="sec-line-grow" />
        <Link to={`/kategori/${slug}`} className="sec-more">
          Daha Fazlası &gt;
        </Link>
      </header>
      <div className="cat-block-layout">
        <div className="cat-block-top">
          <article className="cat-hero-big">
            <NewsCardLink article={a0}>
              <NewsImage src={a0.image} lazy />
              <div className="cat-hero-cap">{a0.title}</div>
            </NewsCardLink>
            <AiOzetButton article={a0} />
          </article>
          <div className="cat-subgrid-2x2">
            {sub4.map((n) => (
              <article key={n.id || n.slug} className="cat-mini-card">
                <NewsCardLink article={n}>
                  <div className="cat-mini-img">
                    <NewsImage src={n.image} lazy />
                  </div>
                  <div className="cat-mini-title">{n.title}</div>
                </NewsCardLink>
                <AiOzetButton article={n} />
              </article>
            ))}
          </div>
        </div>
        <div className="cat-block-bottom">
          {row4.map((n) => (
            <article key={n.id || n.slug} className="cat-row-card">
              <NewsCardLink article={n}>
                <div className="cat-row-img">
                  <NewsImage src={n.image} lazy />
                </div>
                <div className="cat-row-title">{n.title}</div>
              </NewsCardLink>
              <AiOzetButton article={n} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
