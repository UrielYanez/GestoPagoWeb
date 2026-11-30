import { apiClient } from '@/core/http/apiClient';
import type {
  AdminResumenResponseDto,
  ApiResponse,
  CatProductJsonDto,
  ClienteResponseDto,
  ComprobantePagoResponseDto,
  CuentaResponseDto,
  HistorialDepositosRequestDto,
  HistorialDepositosResponseDto,
  PaginatedResponse,
  ProductStatus,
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

  async changeProductsStatus(idsProducto: string[], status: ProductStatus) {
    const res = await apiClient.patch<ApiResponse<number>>('/admin/productos/cambiar-estado', {
      idsProducto,
      status,
    });
    return res.data;
  },

  async deleteProduct(idProducto: string) {
    const res = await apiClient.post<ApiResponse<void>>('/admin/productos/eliminar', { idProducto });
    return res.data;
  },

  async syncProducts() {
    const res = await apiClient.post<ApiResponse<CatProductJsonDto[]>>('/productos/sincronizar');
    return res.data;
  },

  async searchUsers(payload: {
    correo?: string;
    clienteId?: number;
    rol?: RolUsuario;
    activo?: boolean;
    bloqueado?: boolean;
    totpHabilitado?: boolean;
    sesionActiva?: boolean;
    page?: number;
    size?: number;
  }) {
    const res = await apiClient.post<ApiResponse<PaginatedResponse<UsuarioResponseDto>>>('/usuarios/buscar', payload);
    return res.data.datos;
  },

  async createAdminUser(payload: { correo: string; password: string; rol: RolUsuario; clienteId?: number }) {
    const res = await apiClient.post<ApiResponse<UsuarioResponseDto>>('/admin/usuarios/crear-admin', payload);
    return res.data.datos;
  },

  async updateUser(payload: {
    id: number;
    correo?: string;
    rol?: RolUsuario;
    activo?: boolean;
    desbloquear?: boolean;
    forzarCierreSesion?: boolean;
    resetear2fa?: boolean;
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

  async reactivateClient(id: number) {
    const res = await apiClient.post<ApiResponse<ClienteResponseDto>>('/admin/clientes/reactivar', { id });
    return res.data.datos;
  },

  async searchAccounts(payload: {
    numeroCuenta?: string;
    clienteId?: number;
    estatus?: string;
    titular?: string;
    saldoMin?: number;
    saldoMax?: number;
    ordenarPor?: string;
    page?: number;
    size?: number;
  }) {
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

  async getGlobalDeposits(payload: HistorialDepositosRequestDto) {
    const res = await apiClient.post<ApiResponse<HistorialDepositosResponseDto>>(
      '/cuentas/depositos/historial',
      payload,
    );
    return res.data.datos;
  },

  async searchTransactions(payload: {
    correo?: string;
    numeroCuenta?: string;
    estado?: string;
    upc?: string;
    idProducto?: string;
    busqueda?: string;
    montoMin?: number;
    montoMax?: number;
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

  async conciliateTransaction(upc: string) {
    const res = await apiClient.post<ApiResponse<ComprobantePagoResponseDto>>('/pagos/conciliar', { upc });
    return res.data.datos;
  },
};
