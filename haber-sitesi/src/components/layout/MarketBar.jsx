import { FINANCE } from '../../config/constants';

export default function MarketBar() {
  const items = Object.values(FINANCE);

  return (
    <div className="market-bar" aria-label="Piyasa verileri">
      <div className="market-inner">
        {items.map((m) => (
          <span key={m.label} className="market-item">
            <span className="lbl">{m.label}</span>
            <span className="val">{m.val}</span>
            <span className={`perc ${m.up ? 'up' : 'down'}`}>{m.perc}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
