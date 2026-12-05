import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AuthUser } from '@/types/weather';
import { authService } from '@/services/authService';
import { errorMessage } from '@/services/api';
import { useSettings } from './SettingsContext';
import { useToast } from './ToastContext';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName?: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const { applyRemotePreferences } = useSettings();
  const { toast } = useToast();

  const refresh = useCallback(async () => {
    try {
      const result = await authService.me();
      setUser(result.user);
      if (result.user && result.csrf_token) document.cookie = `skyvanta_csrf=${result.csrf_token}; path=/; SameSite=Lax`;
      if (result.user) {
        try {
          applyRemotePreferences(await authService.preferences());
        } catch {
          // Keep local preferences if account preferences cannot be loaded.
        }
      }
    } catch {
      // A transient network failure must not erase a previously authenticated
      // session from the UI. A real unauthenticated response is handled above.
    } finally {
      setLoading(false);
    }
  }, [applyRemotePreferences]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authService.login(email, password);
    setUser(result.user);
    document.cookie = `skyvanta_csrf=${result.csrf_token}; path=/; SameSite=Lax`;
    toast.success('Welcome back to SKYVANTA');
    await refresh();
  }, [refresh, toast]);

  const register = useCallback(async (email: string, password: string, fullName?: string) => {
    const result = await authService.register(email, password, fullName);
    setUser(result.user);
    document.cookie = `skyvanta_csrf=${result.csrf_token}; path=/; SameSite=Lax`;
    toast.success('Your SKYVANTA account is ready');
    await refresh();
  }, [refresh, toast]);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
      setUser(null);
      document.cookie = 'skyvanta_csrf=; path=/; max-age=0';
      toast.info('Signed out of SKYVANTA');
    } catch (error) {
      // Keep the authenticated UI in sync with the still-valid server session.
      // Clearing local state here would make the next /auth/me restore the session.
      toast.error(`Could not sign out: ${errorMessage(error)}`);
    }
  }, [toast]);

  const value = useMemo(() => ({ user, loading, login, register, logout, refresh }), [user, loading, login, register, logout, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
