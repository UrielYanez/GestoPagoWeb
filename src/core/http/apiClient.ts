import axios, { AxiosError } from 'axios';
import { toast } from '@heroui/react';
import { ENV } from '@/core/config/env';
import { sanitizePayload } from '@/core/validation/validators';
import type { ApiResponse } from '@/shared/types/api';

const LEGACY_TOKEN_KEY = 'gestopago_token';
const LEGACY_CART_PREFIX = 'gestopago_cart_';

export function purgeLegacyClientStorage(): void {
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(LEGACY_CART_PREFIX)) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
  }
}

export interface ApiErrorInfo {
  status: number;
  message: string;
  fieldErrors?: Record<string, string>;
  detalles?: Record<string, unknown>;
}

export function extractApiError(error: unknown): ApiErrorInfo {
  if (axios.isAxiosError(error)) {
    const axErr = error as AxiosError<ApiResponse<Record<string, unknown>>>;
    const status = axErr.response?.status ?? 0;
    const payload = axErr.response?.data;

    if (payload && typeof payload === 'object') {
      const msg = payload.mensaje || 'Error al procesar la solicitud.';
      let fieldErrors: Record<string, string> | undefined;
      if (status === 400 && payload.datos && typeof payload.datos === 'object') {
        fieldErrors = {};
        for (const [k, v] of Object.entries(payload.datos)) {
          if (typeof v === 'string') {
            fieldErrors[k] = v;
          }
        }
      }
      return {
        status,
        message: msg,
        fieldErrors,
        detalles: payload.datos && typeof payload.datos === 'object' ? payload.datos : undefined,
      };
    }

    if (axErr.code === 'ECONNABORTED' || status === 504) {
      return {
        status: 504,
        message: 'La solicitud tardó demasiado en responder. Intenta nuevamente.',
      };
    }

    if (!axErr.response) {
      return {
        status: 0,
        message: 'No fue posible establecer conexión en este momento. Intenta nuevamente en unos segundos.',
      };
    }

    return {
      status,
      message: axErr.message || 'Error inesperado en la comunicación.',
    };
  }

  return {
    status: 0,
    message: error instanceof Error ? error.message : 'Ocurrió un error inesperado.',
  };
}

type UnauthorizedHandler = () => void;
let onUnauthorizedCallback: UnauthorizedHandler | null = null;
let hasAuthenticatedSession = false;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorizedCallback = handler;
}

export function setActiveSessionFlag(active: boolean): void {
  hasAuthenticatedSession = active;
}

export const apiClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: 25000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Client-Platform': 'WEB',
  },
});

apiClient.interceptors.request.use((config) => {
  config.withCredentials = true;
  config.headers['X-Client-Platform'] = 'WEB';
  if (config.data && typeof config.data === 'object' && !(config.data instanceof FormData)) {
    config.data = sanitizePayload(config.data);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiResponse<unknown>>) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthCheckOrPublicCall =
      url.includes('/auth/login') ||
      url.includes('/auth/verificar-2fa') ||
      url.includes('/auth/recuperar-2fa') ||
      url.includes('/auth/restablecer-password') ||
      url.includes('/auth/sesion');

    if (status === 401 && !isAuthCheckOrPublicCall && hasAuthenticatedSession) {
      const msg = error.response?.data?.mensaje || 'Tu sesión expiró o fue cerrada en otro dispositivo.';
      hasAuthenticatedSession = false;
      toast.warning('Sesión finalizada', { description: msg });
      onUnauthorizedCallback?.();
    }
    return Promise.reject(error);
  },
);
