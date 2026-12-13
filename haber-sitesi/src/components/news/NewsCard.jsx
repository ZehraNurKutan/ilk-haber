import { Link } from 'react-router-dom';
import { formatDate } from '../../utils/format';
import AiOzetButton from './AiOzetButton';

export default function NewsCard({ article, compact = false }) {
  if (!article) return null;
  const text = [article.summary, article.title].filter(Boolean).join('\n');

  return (
    <article className="news-card">
      <Link to={`/haber/${article.id}`} className="news-card-img">
        <img src={article.image} alt="" loading="lazy" />
      </Link>
      <div className="news-card-body">
        <span className="news-card-cat">{article.category}</span>
        <Link to={`/haber/${article.id}`}>
          <h3 className="news-card-title">{article.title}</h3>
        </Link>
        {!compact && article.summary && (
          <p style={{ fontSize: '0.85rem', color: 'var(--ilk-muted)', margin: '0.25rem 0' }}>
            {article.summary.slice(0, 120)}
            {article.summary.length > 120 ? '…' : ''}
          </p>
        )}
        <span className="news-card-date">{formatDate(article.date)}</span>
        <div className="news-card-actions">
          <AiOzetButton content={text} />
        </div>
      </div>
    </article>
  );
}
