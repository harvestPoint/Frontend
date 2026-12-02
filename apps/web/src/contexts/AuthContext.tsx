// apps/web/src/contexts/AuthContext.tsx
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { EVENTO_SESSAO_EXPIRADA, fetchMe, logoutRequest, type AuthUser } from '@/lib/api';

export type UserRole = 'proprietario' | 'tecnico';

interface AuthContextValue {
  user: AuthUser | null;
  ready: boolean;
  isTecnico: boolean;
  login: (user: AuthUser) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchMe()
      .then((u) => {
        if (!cancelled) setUser(u);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // token recusado pelo servidor (expirou ou a senha foi trocada): volta para o login
  useEffect(() => {
    const sair = () => setUser(null);
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, sair);
    return () => window.removeEventListener(EVENTO_SESSAO_EXPIRADA, sair);
  }, []);

  const login = (u: AuthUser) => setUser(u);
  const logout = async () => {
    // sai mesmo se o servidor não responder (o token local já é apagado)
    try { await logoutRequest(); } catch { /* sem conexão: a sessão local é encerrada igual */ }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, ready, isTecnico: user?.role === 'tecnico', login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>');
  return ctx;
}
