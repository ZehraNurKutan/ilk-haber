import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import SiteLayout from './components/layout/SiteLayout';
import ProtectedRoute from './components/admin/ProtectedRoute';
import AdminLayout from './components/admin/AdminLayout';
import HomePage from './pages/HomePage';
import HaberDetayPage from './pages/HaberDetayPage';
import KategoriPage from './pages/KategoriPage';
import HakkimizdaPage from './pages/HakkimizdaPage';
import IletisimPage from './pages/IletisimPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path="haber/:id" element={<HaberDetayPage />} />
            <Route path="kategori/:slug" element={<KategoriPage />} />
            <Route path="hakkimizda" element={<HakkimizdaPage />} />
            <Route path="iletisim" element={<IletisimPage />} />
          </Route>

          <Route path="admin/giris" element={<AdminLoginPage />} />
          <Route path="admin" element={<Navigate to="/admin/giris" replace />} />
          <Route
            path="admin/panel"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
