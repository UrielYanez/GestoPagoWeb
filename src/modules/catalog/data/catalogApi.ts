import { apiClient } from '@/core/http/apiClient';
import type {
  ApiResponse,
  CatalogoFiltrosResponseDto,
  CatProductJsonDto,
  PaginatedResponse,
} from '@/shared/types/api';

export interface CatalogSearchParams {
  busqueda?: string;
  idCatTipoServicio?: string;
  idServicio?: string;
  tipoOperacion?: string;
  proveedor?: string;
  precioMin?: number;
  precioMax?: number;
  soloMontoAbierto?: boolean;
  incluirInactivos?: boolean;
  estado?: 'TODOS' | 'ACTIVE' | 'INACTIVE';
  ordenarPor?: string;
  page?: number;
  size?: number;
}

export const catalogApi = {
  async getFilters(params?: Partial<CatalogSearchParams>) {
    const res = await apiClient.post<ApiResponse<CatalogoFiltrosResponseDto>>(
      '/productos/filtros',
      params ?? {},
    );
    return res.data.datos;
  },

  async searchProducts(params: CatalogSearchParams) {
    const res = await apiClient.post<ApiResponse<PaginatedResponse<CatProductJsonDto>>>(
      '/productos/buscar',
      params,
    );
    return res.data.datos;
  },

  async getProductDetail(idProducto: string) {
    const res = await apiClient.post<ApiResponse<CatProductJsonDto>>('/productos/detalle', {
      idProducto,
    });
    return res.data.datos;
  },
};
