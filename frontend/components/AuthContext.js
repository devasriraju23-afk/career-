/**
 * AuthContext — global authentication state provider.
 * Wraps the app with user session management.
 */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import {
  saveSession,
  clearSession,
  getStoredUser,
  isAuthenticated,
  authAPI,
  userAPI,
  getErrorMessage
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const router = useRouter();
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true); // true while checking persisted session

  // On mount: rehydrate session from localStorage + cookie
  useEffect(() => {
    const restore = async () => {
      if (isAuthenticated()) {
        const stored = getStoredUser();
        if (stored) setUser(stored);
        // Refresh profile from server to pick up any changes
        try {
          const { data } = await userAPI.getProfile();
          setUser(data);
          localStorage.setItem('career_ai_user', JSON.stringify(data));
        } catch {
          // Token invalid / expired — clear
          clearSession();
          setUser(null);
        }
      }
      setLoading(false);
    };
    restore();
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    saveSession(data.access_token, data.user);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const { data } = await authAPI.register({ name, email, password });
    saveSession(data.access_token, data.user);
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try { await authAPI.logout(); } catch { /* ignore */ }
    clearSession();
    setUser(null);
    router.push('/auth/login');
  }, [router]);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await userAPI.getProfile();
      setUser(data);
      localStorage.setItem('career_ai_user', JSON.stringify(data));
      return data;
    } catch { return null; }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
