import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getToken, setToken } from '../api/client';
import { login as apiLogin, logout as apiLogout } from '../api/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = getToken();
    if (t) {
      try {
        const payload = JSON.parse(atob(t.split('.')[1]));
        setUser({
          id: payload.id,
          role: payload.role,
          email: payload.email,
          username: payload.username,
        });
      } catch {
        setToken(null);
      }
    }
    setReady(true);
  }, []);

  const login = useCallback(async (email, password) => {
    const { user: u } = await apiLogin(email, password);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(() => {
    apiLogout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, ready, login, logout, isAdmin: user?.role === 'admin' || user?.role === 'editor' }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth AuthProvider içinde kullanılmalı');
  return ctx;
}
