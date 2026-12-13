import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getToken } from '../../api/client';

export default function ProtectedRoute({ children }) {
  const { ready, isAdmin } = useAuth();
  const token = getToken();

  if (!ready) {
    return <div className="loading-block">Yükleniyor…</div>;
  }

  if (!token || !isAdmin) {
    return <Navigate to="/admin/giris" replace />;
  }

  return children;
}
