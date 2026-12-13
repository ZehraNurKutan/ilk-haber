import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getToken } from '../../api/client';
import { fetchAdminStats, fetchAdminNews } from '../../api/news';
import { formatDate } from '../../utils/format';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = getToken();
    Promise.all([fetchAdminStats(token), fetchAdminNews(token, { limit: 25 })])
      .then(([s, list]) => {
        setStats(s);
        setNews(list);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-block">Panel yükleniyor…</div>;
  if (error) return <div className="error-block">{error}</div>;

  const cards = [
    { lbl: 'Toplam Haber', num: stats?.newsTotal ?? '—' },
    { lbl: 'Kullanıcı', num: stats?.usersTotal ?? '—' },
    { lbl: 'Yorum', num: stats?.commentsTotal ?? '—' },
    { lbl: 'Bugün Görüntülenme', num: stats?.viewsToday ?? '—' },
    { lbl: 'Bekleyen Yorum', num: stats?.pendingComments ?? '—' },
  ];

  return (
    <>
      <h2 style={{ marginTop: 0, color: 'var(--ilk-red)' }}>Dashboard</h2>
      <div className="stats-grid">
        {cards.map((c) => (
          <div key={c.lbl} className="stat-card">
            <div className="num">{c.num}</div>
            <div className="lbl">{c.lbl}</div>
          </div>
        ))}
      </div>
      <h3>Son Haberler</h3>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Başlık</th>
              <th>Kategori</th>
              <th>Tarih</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {news.map((n) => (
              <tr key={n.id}>
                <td>{n.id}</td>
                <td>{n.title?.slice(0, 60)}</td>
                <td>{n.category}</td>
                <td>{formatDate(n.date)}</td>
                <td>
                  <Link to={`/haber/${n.id}`} target="_blank" rel="noreferrer">
                    Görüntüle
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
