import { apiClient } from '@/core/http/apiClient';
import type {
  ApiResponse,
  CuentaResponseDto,
  HistorialDepositosRequestDto,
  HistorialDepositosResponseDto,
} from '@/shared/types/api';

export const accountsApi = {
  async getMyAccounts() {
    const res = await apiClient.post<ApiResponse<CuentaResponseDto[]>>('/cuentas/mis-cuentas');
    return res.data.datos || [];
  },

  async createAccount(clienteId?: number) {
    const res = await apiClient.post<ApiResponse<CuentaResponseDto>>(
      '/cuentas',
      clienteId ? { clienteId } : {},
    );
    return res.data.datos;
  },

  async deposit(payload: { numeroCuenta: string; monto: number; concepto?: string }) {
    const res = await apiClient.post<ApiResponse<CuentaResponseDto>>('/cuentas/depositar', payload);
    return res.data.datos;
  },

  async getDepositHistory(payload: HistorialDepositosRequestDto) {
    const res = await apiClient.post<ApiResponse<HistorialDepositosResponseDto>>(
      '/cuentas/depositos/historial',
      payload,
    );
    return res.data.datos;
  },
};
