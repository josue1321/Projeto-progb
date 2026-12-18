import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setToken, setUnauthorizedHandler } from './api';
import { storage } from './storage';
import type { Auth } from './types';

const KEY = 'giro_auth';

type AuthCtx = {
  auth: Auth | null;
  ready: boolean;
  signIn: (mode: 'login' | 'register', body: Record<string, string>) => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<Auth | null>(null);
  const [ready, setReady] = useState(false);

  const signOut = useCallback(async () => {
    setToken(null);
    setAuth(null);
    await storage.remove(KEY);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => void signOut());
    (async () => {
      try {
        const raw = await storage.get(KEY);
        const saved = raw ? (JSON.parse(raw) as Auth) : null;
        if (saved && new Date(saved.expiresAt).getTime() > Date.now()) {
          setToken(saved.token);
          setAuth(saved);
        } else if (saved) {
          await storage.remove(KEY);
        }
      } catch {
        /* corrupt entry: start signed out */
      } finally {
        setReady(true);
      }
    })();
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const signIn: AuthCtx['signIn'] = useCallback(async (mode, body) => {
    const a = await api<Auth>(`/auth/${mode}`, { method: 'POST', body });
    setToken(a.token);
    setAuth(a);
    await storage.set(KEY, JSON.stringify(a));
  }, []);

  const value = useMemo(() => ({ auth, ready, signIn, signOut }), [auth, ready, signIn, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}
