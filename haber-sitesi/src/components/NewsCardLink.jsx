import { Link } from 'react-router-dom';

export default function NewsCardLink({ article, className = '', children }) {
  if (!article?.id) return <div className={className}>{children}</div>;
  return (
    <Link to={`/haber/${article.id}`} className={`news-card-link ${className}`.trim()}>
      {children}
    </Link>
  );
}

