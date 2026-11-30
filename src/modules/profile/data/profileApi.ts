import { apiClient } from '@/core/http/apiClient';
import type { ApiResponse, ClienteResponseDto } from '@/shared/types/api';

export const profileApi = {
  async getMyProfile() {
    const res = await apiClient.post<ApiResponse<ClienteResponseDto>>('/clientes/mi-perfil');
    return res.data.datos;
  },

  async updateProfile(payload: Record<string, unknown>) {
    const res = await apiClient.patch<ApiResponse<ClienteResponseDto>>('/clientes/actualizar', payload);
    return res.data.datos;
  },

  async deactivateProfile(id: number) {
    const res = await apiClient.post<ApiResponse<void>>('/clientes/desactivar', { id });
    return res.data;
  },
};
