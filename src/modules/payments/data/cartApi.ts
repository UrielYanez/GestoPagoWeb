import { apiClient } from '@/core/http/apiClient';
import type { ApiResponse, CarritoResponseDto } from '@/shared/types/api';

export const cartApi = {
  async getMyCart() {
    const res = await apiClient.post<ApiResponse<CarritoResponseDto>>('/carrito/mi-carrito');
    return res.data.datos;
  },

  async addItem(idProducto: string, cantidad = 1) {
    const res = await apiClient.post<ApiResponse<CarritoResponseDto>>('/carrito/agregar', {
      idProducto,
      cantidad,
    });
    return res.data.datos;
  },

  async updateItem(payload: {
    idProducto: string;
    cantidad?: number;
    seleccionado?: boolean;
    montoVariable?: string;
  }) {
    const res = await apiClient.patch<ApiResponse<CarritoResponseDto>>('/carrito/actualizar', payload);
    return res.data.datos;
  },

  async selectAll(seleccionado: boolean) {
    const res = await apiClient.patch<ApiResponse<CarritoResponseDto>>('/carrito/seleccionar-todos', {
      seleccionado,
    });
    return res.data.datos;
  },

  async removeItems(idProductos: string[]) {
    const res = await apiClient.post<ApiResponse<CarritoResponseDto>>('/carrito/eliminar', {
      idProductos,
    });
    return res.data.datos;
  },

  async clearCart() {
    const res = await apiClient.post<ApiResponse<CarritoResponseDto>>('/carrito/vaciar');
    return res.data.datos;
  },
};
