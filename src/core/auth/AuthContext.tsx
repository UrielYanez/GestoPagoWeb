import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  apiClient,
  purgeLegacyClientStorage,
  registerUnauthorizedHandler,
  setActiveSessionFlag,
} from '@/core/http/apiClient';
import type { ApiResponse, LoginResponseDto, RolUsuario } from '@/shared/types/api';

export interface AuthSession {
  correo: string;
  rol: RolUsuario;
  clienteId?: number;
  nombreCliente?: string;
  numeroCuentaPrincipal?: string;
  saldoDisponible?: number;
  sessionId?: string;
}

interface AuthContextValue {
  session: AuthSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAdmin: boolean;
  setAuthenticatedSession: (data: LoginResponseDto) => void;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  clearLocalSession: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapLoginToSession(data: LoginResponseDto): AuthSession {
  return {
    correo: data.correo,
    rol: data.rol || 'CLIENTE',
    clienteId: data.clienteId,
    nombreCliente: data.nombreCliente,
    numeroCuentaPrincipal: data.numeroCuentaPrincipal,
    saldoDisponible: data.saldoDisponible,
    sessionId: data.sessionId,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const clearLocalSession = useCallback(() => {
    purgeLegacyClientStorage();
    setActiveSessionFlag(false);
    setSession(null);
  }, []);

  const refreshSession = useCallback(async () => {
    purgeLegacyClientStorage();
    try {
      const res = await apiClient.post<ApiResponse<LoginResponseDto>>('/auth/sesion');
      if (res.data.exito && res.data.datos) {
        setActiveSessionFlag(true);
        setSession(mapLoginToSession(res.data.datos));
      } else {
        clearLocalSession();
      }
    } catch {
      clearLocalSession();
    } finally {
      setIsLoading(false);
    }
  }, [clearLocalSession]);

  useEffect(() => {
    registerUnauthorizedHandler(clearLocalSession);
    void refreshSession();
    return () => registerUnauthorizedHandler(null);
  }, [clearLocalSession, refreshSession]);

  const setAuthenticatedSession = useCallback((data: LoginResponseDto) => {
    purgeLegacyClientStorage();
    setActiveSessionFlag(true);
    setSession(mapLoginToSession(data));
  }, []);

  const logout = useCallback(async () => {
    try {
      if (session) {
        await apiClient.post('/auth/logout');
      }
    } catch {
    } finally {
      try {
        sessionStorage.removeItem('gestopago_cart');
      } catch {
      }
      clearLocalSession();
    }
  }, [session, clearLocalSession]);

  return (
    <AuthContext.Provider
      value={{
        session,
        isAuthenticated: session !== null,
        isLoading,
        isAdmin: session?.rol === 'ADMIN',
        setAuthenticatedSession,
        refreshSession,
        logout,
        clearLocalSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return ctx;
}
