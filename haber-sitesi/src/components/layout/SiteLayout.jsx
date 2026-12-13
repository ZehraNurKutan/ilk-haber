import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import TickerBar from './TickerBar';
import MarketBar from './MarketBar';
import { fetchNewsList } from '../../api/news';

export default function SiteLayout() {
  const [tickerItems, setTickerItems] = useState([]);

  useEffect(() => {
    fetchNewsList({ limit: 15 })
      .then(({ items }) => setTickerItems(items.map((n) => n.title)))
      .catch(() => setTickerItems([]));
  }, []);

  return (
    <>
      <Header />
      <TickerBar items={tickerItems} />
      <MarketBar />
      <main className="site-main">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
