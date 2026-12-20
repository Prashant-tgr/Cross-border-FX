// ─────────────────────────────────────────────────────────────────
// AuthContext — Global authentication state
// Replaces page-level useState for currentUser in the web version
// ─────────────────────────────────────────────────────────────────
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { getMeApi, loginApi, registerApi, verifyEmailApi, logoutApi } from '../lib/api';
import { storage } from '../lib/storage';
import type { AuthUser, AuthResponse } from '../types/fx';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  sessionError: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, companyName: string) => Promise<string>;
  verifyEmail: (email: string, otp: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const validationPromise = useRef<Promise<void> | null>(null);

  const validateSession = useCallback(async (isInitialization = false) => {
    if (validationPromise.current) {
      await validationPromise.current;
      return;
    }
    if (isInitialization) setIsLoading(true);
    setSessionError(null);

    const request = (async () => {
      const result = await getMeApi();
      if (result.status === 'authenticated') {
        setUser(result.user);
        setSessionError(null);
      } else if (result.status === 'unauthenticated') {
        await storage.deleteToken();
        setUser(null);
        setSessionError(null);
      } else {
        setSessionError(result.message);
      }
    })();
    validationPromise.current = request;
    try {
      await request;
    } finally {
      validationPromise.current = null;
      if (isInitialization) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void validateSession(true);
  }, [validateSession]);

  const refresh = useCallback(async () => {
    await validateSession(false);
  }, [validateSession]);

  const login = useCallback(async (email: string, password: string) => {
    setSessionError(null);
    setUser(null);
    await storage.deleteToken();
    const res: AuthResponse = await loginApi(email, password);
    setUser(res.user);
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string, companyName: string) => {
      return registerApi({ name, email, password, companyName });
    },
    []
  );

  const verifyEmail = useCallback(async (email: string, otp: string) => {
    setSessionError(null);
    setUser(null);
    await storage.deleteToken();
    const res: AuthResponse = await verifyEmailApi(email, otp);
    setUser(res.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } finally {
      setUser(null);
      setSessionError(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        sessionError,
        login,
        register,
        verifyEmail,
        logout,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
