import { PLACEHOLDER_IMAGE } from '../utils/news';

export default function NewsImage({ src, alt = '', className = '', lazy }) {
  const url = src && String(src).trim() ? src : PLACEHOLDER_IMAGE;
  return (
    <img
      src={url}
      alt={alt}
      className={className}
      loading={lazy ? 'lazy' : undefined}
      referrerPolicy="no-referrer"
      onError={(e) => {
        e.target.onerror = null;
        e.target.src = PLACEHOLDER_IMAGE;
      }}
    />
  );
}

