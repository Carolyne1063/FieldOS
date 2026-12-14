'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from './api';
import type { SessionUser } from './types';

type Status = 'loading' | 'authenticated' | 'anonymous';

interface SignupInput {
  organizationName: string;
  name: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  user: SessionUser | null;
  status: Status;
  login: (email: string, password: string) => Promise<SessionUser>;
  signup: (input: SignupInput) => Promise<SessionUser>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<SessionUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    let cancelled = false;
    api<{ user: SessionUser }>('/auth/me')
      .then((res) => {
        if (cancelled) return;
        setUser(res.user);
        setStatus('authenticated');
      })
      .catch(() => {
        if (cancelled) return;
        setUser(null);
        setStatus('anonymous');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const startSession = useCallback((next: SessionUser) => {
    setUser(next);
    setStatus('authenticated');
    return next;
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api<{ user: SessionUser }>('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      return startSession(res.user);
    },
    [startSession],
  );

  const signup = useCallback(
    async (input: SignupInput) => {
      const res = await api<{ user: SessionUser }>('/auth/signup', {
        method: 'POST',
        body: input,
      });
      return startSession(res.user);
    },
    [startSession],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const res = await api<{ user: SessionUser }>('/auth/change-password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      return startSession(res.user);
    },
    [startSession],
  );

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    setUser(null);
    setStatus('anonymous');
  }, []);

  const value = useMemo(
    () => ({ user, status, login, signup, changePassword, logout }),
    [user, status, login, signup, changePassword, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}