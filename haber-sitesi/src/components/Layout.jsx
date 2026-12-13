import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import Ticker from './Ticker';
import MarketStrip from './MarketStrip';
import TobiWidget from './TobiWidget';
import { categories as fetchCategories, newsList } from '../api/newsApi';
import { normalizeArticle, FINANCE_DATA } from '../utils/news';

export default function Layout() {
  const [categories, setCategories] = useState([]);
  const [tickerItems, setTickerItems] = useState([]);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [cats, listData] = await Promise.all([
          fetchCategories().catch(() => []),
          newsList({ page: 1, limit: 28 }),
        ]);
        setCategories(Array.isArray(cats) ? cats : []);
        setTickerItems((listData.items || []).map(normalizeArticle).filter(Boolean));
      } catch (e) {
        setApiError(e.message || 'API bağlantı hatası');
      }
    })();
  }, []);

  const altin = FINANCE_DATA.altin;
  const goldLabel = `ALTIN <strong>${altin.val}</strong> ${altin.up ? '<span style="color:#90EE90">▲</span>' : '<span style="color:#FFB4B4">▼</span>'}`;

  return (
    <>
      {apiError && (
        <div
          id="api-error-banner"
          role="alert"
          style={{
            padding: '10px 16px',
            textAlign: 'center',
            fontSize: 14,
            color: '#fff',
            background: '#7f1d1d',
          }}
        >
          {apiError} — Backend: http://localhost:3000 çalışıyor mu?
        </div>
      )}
      <Header categories={categories} goldLabel={goldLabel} />
      <Ticker items={tickerItems} />
      <MarketStrip />
      <Outlet />
      <Footer categories={categories} />
      <TobiWidget />
    </>
  );
}
