import { apiClient } from '@/core/http/apiClient';
import type { ApiResponse, ClienteResponseDto, LoginResponseDto } from '@/shared/types/api';

export const authApi = {
  async login(payload: { correo: string; password: string; plataforma?: string }) {
    const res = await apiClient.post<ApiResponse<LoginResponseDto>>('/auth/login', {
      ...payload,
      plataforma: payload.plataforma || 'WEB',
    });
    return res.data.datos;
  },

  async verify2fa(payload: {
    challengeToken: string;
    codigo2fa: string;
    forzarCierreSesion: boolean;
    solicitarRevincularQr?: boolean;
  }) {
    const res = await apiClient.post<ApiResponse<LoginResponseDto>>('/auth/verificar-2fa', payload);
    return res.data.datos;
  },

  async recover2fa(payload: { challengeToken: string; mostrarQr: boolean }) {
    const res = await apiClient.post<ApiResponse<LoginResponseDto>>('/auth/recuperar-2fa', payload);
    return res.data.datos;
  },

  async iniciarVinculacion2fa(password: string) {
    const res = await apiClient.post<ApiResponse<LoginResponseDto>>('/auth/2fa/iniciar-vinculacion', { password });
    return res.data.datos;
  },

  async confirmarVinculacion2fa(codigo2fa: string) {
    const res = await apiClient.post<ApiResponse<LoginResponseDto>>('/auth/2fa/confirmar-vinculacion', { codigo2fa });
    return res.data.datos;
  },

  async requestPasswordRecovery(correo: string) {
    const res = await apiClient.post<ApiResponse<void>>('/auth/solicitar-recuperacion-password', { correo });
    return res.data;
  },

  async resetPassword(payload: { correo: string; codigo: string; nuevaPassword: string }) {
    const res = await apiClient.post<ApiResponse<void>>('/auth/restablecer-password', payload);
    return res.data;
  },

  async registerClient(payload: Record<string, unknown>) {
    const res = await apiClient.post<ApiResponse<ClienteResponseDto>>('/clientes', payload);
    return res.data.datos;
  },

  async reactivateAccount(payload: {
    correo: string;
    password: string;
    curp: string;
    rfc: string;
    fechaNacimiento: string;
  }) {
    const res = await apiClient.post<ApiResponse<void>>('/clientes/reactivar', payload);
    return res.data;
  },
};
