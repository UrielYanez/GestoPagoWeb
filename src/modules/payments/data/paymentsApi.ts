import { apiClient } from '@/core/http/apiClient';
import type { ApiResponse, ComprobantePagoResponseDto, ResultadoCarritoPagoResponseDto } from '@/shared/types/api';

export const paymentsApi = {
  async requestPin(payload: { numeroCuenta: string; monto: number; concepto: string }) {
    const res = await apiClient.post<ApiResponse<void>>('/pagos/solicitar-pin', payload);
    return res.data;
  },

  async processPayment(payload: {
    numeroCuenta: string;
    idServicio: string;
    idProducto: string;
    precio: number;
    distribuidor?: string;
    bandera: boolean;
    telefono?: string;
    referencia?: string;
    pin: string;
    idOperacionCliente: string;
  }) {
    const res = await apiClient.post<ApiResponse<ComprobantePagoResponseDto>>('/pagos/procesar', payload);
    return res.data.datos;
  },

  async processCart(payload: {
    numeroCuenta: string;
    pin: string;
    items: Array<{
      idServicio: string;
      idProducto: string;
      precio: number;
      bandera: boolean;
      telefono?: string;
      referencia?: string;
      cantidad: number;
    }>;
  }) {
    const res = await apiClient.post<ApiResponse<ResultadoCarritoPagoResponseDto>>(
      '/pagos/procesar-lote',
      payload,
    );
    return res.data.datos;
  },

  async conciliatePayment(payload: { upc?: string; idOperacionCliente?: string }) {
    const res = await apiClient.post<ApiResponse<ComprobantePagoResponseDto>>('/pagos/conciliar', payload);
    return res.data.datos;
  },
};
