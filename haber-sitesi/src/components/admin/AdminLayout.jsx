import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { BRAND } from '../../config/constants';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/admin/giris');
  }

  return (
    <div className="admin-shell">
      <header className="admin-top">
        <h1>{BRAND.name} — Yönetim</h1>
        <div className="admin-top-actions">
          <span>{user?.email || user?.username}</span>
          <Link to="/">Siteye dön</Link>
          <button type="button" onClick={handleLogout}>
            Çıkış
          </button>
        </div>
      </header>
      <div className="admin-body">
        <Outlet />
      </div>
    </div>
  );
}
