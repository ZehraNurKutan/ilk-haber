import { FINANCE_DATA } from '../utils/news';

const LABELS = {
  bist: 'BIST',
  dolar: 'DOLAR',
  altin: 'ALTIN',
  euro: 'EURO',
  gumus: 'GÜMÜŞ',
  bitcoin: 'BITCOIN',
};

export default function MarketStrip() {
  return (
    <div className="ah-strip">
      <div className="ah-strip-inner">
        <div className="ah-market-row">
          {Object.entries(FINANCE_DATA).map(([k, v]) => (
            <div key={k} className="market-box">
              <span>{LABELS[k]}</span>
              <strong>{v.val}</strong>
              <em className={v.up ? 'up' : 'down'}>
                {v.perc}
                {v.up ? ' ▲' : ' ▼'}
              </em>
            </div>
          ))}
        </div>
        <div className="ah-strip-widgets">
          <div className="ah-widget ah-widget-weather">
            <span className="ah-widget-icon" aria-hidden="true">⛅</span>
            <div>
              <div className="ah-widget-k">ANKARA</div>
              <div className="ah-widget-v">22°C</div>
              <div className="ah-widget-s">Parçalı bulutlu</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

