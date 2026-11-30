import { apiClient } from '@/core/http/apiClient';
import type { ApiResponse, ComprobantePagoResponseDto, PaginatedResponse } from '@/shared/types/api';

export const historyApi = {
  async getHistory(payload: {
    numeroCuenta?: string;
    estado?: string;
    page?: number;
    size?: number;
  }) {
    const res = await apiClient.post<ApiResponse<PaginatedResponse<ComprobantePagoResponseDto>>>(
      '/pagos/historial',
      payload,
    );
    return res.data.datos;
  },
};
