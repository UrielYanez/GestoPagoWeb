import { apiClient } from '@/core/http/apiClient';
import type {
  AdminResumenResponseDto,
  ApiResponse,
  CatProductJsonDto,
  ClienteResponseDto,
  ComprobantePagoResponseDto,
  CuentaResponseDto,
  PaginatedResponse,
  RolUsuario,
  UsuarioResponseDto,
} from '@/shared/types/api';

export const adminApi = {
  async getSummary() {
    const res = await apiClient.post<ApiResponse<AdminResumenResponseDto>>('/admin/resumen');
    return res.data.datos;
  },

  async createProduct(payload: Record<string, unknown>) {
    const res = await apiClient.post<ApiResponse<CatProductJsonDto>>('/admin/productos', payload);
    return res.data.datos;
  },

  async updateProduct(payload: Record<string, unknown>) {
    const res = await apiClient.patch<ApiResponse<CatProductJsonDto>>('/admin/productos/actualizar', payload);
    return res.data.datos;
  },

  async deleteProduct(idProducto: string) {
    const res = await apiClient.post<ApiResponse<void>>('/admin/productos/eliminar', { idProducto });
    return res.data;
  },

  async syncProducts() {
    const res = await apiClient.post<ApiResponse<CatProductJsonDto[]>>('/productos/sincronizar');
    return res.data;
  },

  async searchUsers(payload: { correo?: string; clienteId?: number; activo?: boolean; page?: number; size?: number }) {
    const res = await apiClient.post<ApiResponse<PaginatedResponse<UsuarioResponseDto>>>('/usuarios/buscar', payload);
    return res.data.datos;
  },

  async createAdminUser(payload: { correo: string; password: string; rol: RolUsuario; clienteId?: number }) {
    const res = await apiClient.post<ApiResponse<UsuarioResponseDto>>('/admin/usuarios/crear-admin', payload);
    return res.data.datos;
  },

  async updateUser(payload: {
    id: number;
    rol?: RolUsuario;
    activo?: boolean;
    desbloquear?: boolean;
    forzarCierreSesion?: boolean;
    nuevaPassword?: string;
  }) {
    const res = await apiClient.patch<ApiResponse<UsuarioResponseDto>>('/admin/usuarios/actualizar', payload);
    return res.data.datos;
  },

  async searchClients(payload: Record<string, unknown>) {
    const res = await apiClient.post<ApiResponse<PaginatedResponse<ClienteResponseDto>>>('/clientes/buscar', payload);
    return res.data.datos;
  },

  async updateClient(payload: Record<string, unknown>) {
    const res = await apiClient.patch<ApiResponse<ClienteResponseDto>>('/clientes/actualizar', payload);
    return res.data.datos;
  },

  async deactivateClient(id: number) {
    const res = await apiClient.post<ApiResponse<void>>('/clientes/desactivar', { id });
    return res.data;
  },

  async searchAccounts(payload: { numeroCuenta?: string; clienteId?: number; estatus?: string; page?: number; size?: number }) {
    const res = await apiClient.post<ApiResponse<PaginatedResponse<CuentaResponseDto>>>('/cuentas/buscar', payload);
    return res.data.datos;
  },

  async createAccountForClient(clienteId: number) {
    const res = await apiClient.post<ApiResponse<CuentaResponseDto>>('/cuentas', { clienteId });
    return res.data.datos;
  },

  async depositAccount(payload: { numeroCuenta: string; monto: number; concepto?: string }) {
    const res = await apiClient.post<ApiResponse<CuentaResponseDto>>('/cuentas/depositar', payload);
    return res.data.datos;
  },

  async updateAccount(payload: { numeroCuenta: string; saldo?: number; estatus?: string }) {
    const res = await apiClient.patch<ApiResponse<CuentaResponseDto>>('/cuentas/actualizar', payload);
    return res.data.datos;
  },

  async searchTransactions(payload: {
    correo?: string;
    numeroCuenta?: string;
    estado?: string;
    upc?: string;
    idProducto?: string;
    fechaInicio?: string;
    fechaFin?: string;
    page?: number;
    size?: number;
  }) {
    const res = await apiClient.post<ApiResponse<PaginatedResponse<ComprobantePagoResponseDto>>>(
      '/admin/transacciones/buscar',
      payload,
    );
    return res.data.datos;
  },
};
