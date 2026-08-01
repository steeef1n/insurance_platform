import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, type User } from '../api/client';
import { AuthContext, type AuthState } from './auth';

const STORAGE_KEY = 'ip_auth';

interface StoredAuth {
  user: User;
  accessToken: string;
  refreshToken: string;
}

function loadStored(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredAuth) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => loadStored()?.user ?? null);
  const [accessToken, setAccessToken] = useState<string | null>(() => loadStored()?.accessToken ?? null);
  const [refreshToken, setRefreshToken] = useState<string | null>(() => loadStored()?.refreshToken ?? null);
  const initialRefreshAttempted = useRef(false);

  useEffect(() => {
    if (user && accessToken && refreshToken) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ user, accessToken, refreshToken }));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [user, accessToken, refreshToken]);

  const applyTokens = useCallback((res: { access_token: string; refresh_token: string; user: User }) => {
    setUser(res.user);
    setAccessToken(res.access_token);
    setRefreshToken(res.refresh_token);
  }, []);

  const refreshSession = useCallback(async () => {
    if (!refreshToken) return;
    try {
      applyTokens(await api.refresh(refreshToken));
    } catch {
      setUser(null);
      setAccessToken(null);
      setRefreshToken(null);
    }
  }, [applyTokens, refreshToken]);

  useEffect(() => {
    if (!refreshToken) return;
    const initialTimer = !initialRefreshAttempted.current
      ? window.setTimeout(() => {
        initialRefreshAttempted.current = true;
        void refreshSession();
      }, 0)
      : undefined;
    const timer = window.setInterval(() => void refreshSession(), 10 * 60 * 1000);
    return () => {
      if (initialTimer !== undefined) window.clearTimeout(initialTimer);
      window.clearInterval(timer);
    };
  }, [refreshSession, refreshToken]);

  const login = useCallback(async (phone: string, code: string, password: string) => {
    applyTokens(await api.login(phone, code, password));
  }, [applyTokens]);

  const register: AuthState['register'] = async (payload) => {
    applyTokens(await api.register(payload));
  };

  const updateProfile: AuthState['updateProfile'] = async (payload) => {
    if (!accessToken) throw new Error('Требуется авторизация');
    const updated = await api.updateMe(payload, accessToken);
    setUser(updated);
  };

  const confirmPhoneChange: AuthState['confirmPhoneChange'] = async (code) => {
    if (!accessToken) throw new Error('Требуется авторизация');
    const updated = await api.confirmPhoneChange(code, accessToken);
    setUser(updated);
  };

  const logout = useCallback(() => {
    if (refreshToken) {
      api.logout(refreshToken).catch(() => undefined);
    }
    setUser(null);
    setAccessToken(null);
    setRefreshToken(null);
  }, [refreshToken]);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        refreshToken,
        isAuthenticated: !!user && !!accessToken,
        login,
        register,
        updateProfile,
        confirmPhoneChange,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
