import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchNewsById } from '../api/news';
import { formatDate } from '../utils/format';
import AiOzetButton from '../components/news/AiOzetButton';

export default function HaberDetayPage() {
  const { id } = useParams();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    fetchNewsById(id)
      .then((a) => {
        if (!cancelled) setArticle(a);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message || 'Haber bulunamadı');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <div className="loading-block">Haber yükleniyor…</div>;
  if (error || !article) {
    return (
      <div className="error-block">
        <p>{error || 'Haber bulunamadı'}</p>
        <Link to="/">Ana sayfaya dön</Link>
      </div>
    );
  }

  const body = article.content || article.summary || '';
  const ozetText = [article.title, article.summary, body].filter(Boolean).join('\n');

  return (
    <article className="article-page">
      <span className="news-card-cat">{article.category}</span>
      <h1 className="article-title">{article.title}</h1>
      <p className="article-meta">
        {formatDate(article.date)}
        {article.sourceName ? ` · ${article.sourceName}` : ''}
      </p>
      <img className="article-hero-img" src={article.image} alt="" />
      <div style={{ marginBottom: '1rem' }}>
        <AiOzetButton content={ozetText} inline />
      </div>
      <div
        className="article-content"
        dangerouslySetInnerHTML={{
          __html: body.includes('<') ? body : `<p>${body.replace(/\n/g, '</p><p>')}</p>`,
        }}
      />
    </article>
  );
}
