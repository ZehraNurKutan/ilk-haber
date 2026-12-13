export default function TickerBar({ items = [] }) {
  const list = items.length ? items : ['İLKHABER — Son dakika haberleri yükleniyor…'];
  const doubled = [...list, ...list];

  return (
    <div className="ticker-bar" role="marquee" aria-live="polite">
      <div className="ticker-inner">
        <span className="ticker-label">Son Dakika</span>
        <div className="ticker-track">
          <div className="ticker-content">
            {doubled.map((t, i) => (
              <span key={`${i}-${t.slice(0, 20)}`}>{t}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
