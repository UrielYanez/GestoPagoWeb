import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CartProvider, useCart } from '@/core/cart/CartContext';
import type { CarritoResponseDto, CatProductJsonDto } from '@/shared/types/api';

const mockAuthState = {
  isAuthenticated: true,
  session: { correo: 'aguayomar77@gmail.com', rol: 'CLIENTE' as const },
  refreshSession: vi.fn(),
};

vi.mock('@/core/auth/AuthContext', () => ({
  useAuth: () => mockAuthState,
}));

const mockCartApi = vi.hoisted(() => ({
  getMyCart: vi.fn(),
  addItem: vi.fn(),
  updateItem: vi.fn(),
  selectAll: vi.fn(),
  removeItems: vi.fn(),
  clearCart: vi.fn(),
}));

vi.mock('@/modules/payments/data/cartApi', () => ({
  cartApi: mockCartApi,
}));

const prodA: CatProductJsonDto = {
  idProducto: '406',
  idServicio: '133',
  servicio: 'Telcel',
  producto: 'Recarga $100',
  precio: 100,
  idCatTipoServicio: '2',
  nombreCategoria: 'Recargas Telcel',
  tipoFront: '1',
  tipoOperacionSugerido: 'RECARGA',
  status: 'ACTIVE',
};

const prodB: CatProductJsonDto = {
  idProducto: '501',
  idServicio: '201',
  servicio: 'Xbox',
  producto: 'Xbox $300',
  precio: 300,
  idCatTipoServicio: '11',
  nombreCategoria: 'Entretenimiento y Gift Cards',
  tipoFront: '1',
  tipoOperacionSugerido: 'GIFTCARD',
  status: 'ACTIVE',
};

function makeServerResponse(
  entries: Array<{ product: CatProductJsonDto; quantity: number; selected: boolean; montoVariable?: string }>,
): CarritoResponseDto {
  return {
    items: entries,
    totalItemsCount: entries.length,
    totalUnitsCount: entries.reduce((acc, e) => acc + e.quantity, 0),
    selectedUnitsCount: entries.filter((e) => e.selected).reduce((acc, e) => acc + e.quantity, 0),
    selectedTotal: entries
      .filter((e) => e.selected)
      .reduce((acc, e) => acc + Number(e.product.precio || 0) * e.quantity, 0),
  };
}

describe('CartContext carrito sincronizado multi-producto', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthState.isAuthenticated = true;
    localStorage.clear();
    sessionStorage.clear();
    mockCartApi.getMyCart.mockResolvedValue(
      makeServerResponse([{ product: prodA, quantity: 1, selected: true }]),
    );
    mockCartApi.addItem.mockResolvedValue(
      makeServerResponse([
        { product: prodA, quantity: 1, selected: true },
        { product: prodB, quantity: 1, selected: true },
      ]),
    );
    mockCartApi.updateItem
      .mockResolvedValueOnce(
        makeServerResponse([
          { product: prodA, quantity: 1, selected: true },
          { product: prodB, quantity: 2, selected: true },
        ]),
      )
      .mockResolvedValueOnce(
        makeServerResponse([
          { product: prodA, quantity: 1, selected: false },
          { product: prodB, quantity: 2, selected: true },
        ]),
      );
    mockCartApi.removeItems.mockResolvedValue(
      makeServerResponse([{ product: prodA, quantity: 1, selected: false }]),
    );
    mockCartApi.selectAll.mockResolvedValue(
      makeServerResponse([
        { product: prodA, quantity: 1, selected: true },
        { product: prodB, quantity: 2, selected: true },
      ]),
    );
    mockCartApi.clearCart.mockResolvedValue(makeServerResponse([]));
  });

  it('hidrata desde backend, permite seleccionar/deseleccionar y no guarda en localStorage ni sessionStorage', async () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <CartProvider>{children}</CartProvider>
    );
    const { result, rerender } = renderHook(() => useCart(), { wrapper });

    await waitFor(() => {
      expect(result.current.totalItemsCount).toBe(1);
    });
    expect(mockCartApi.getMyCart).toHaveBeenCalledTimes(1);

    await act(async () => {
      result.current.addItem(prodB);
    });
    expect(mockCartApi.addItem).toHaveBeenCalledWith('501', 1);

    await act(async () => {
      result.current.incrementItem('406');
    });
    expect(result.current.items.find((i) => i.product.idProducto === '406')?.quantity).toBe(1);
    expect(mockCartApi.updateItem).not.toHaveBeenCalledWith({ idProducto: '406', cantidad: 2 });

    await act(async () => {
      result.current.incrementItem('501');
    });
    expect(mockCartApi.updateItem).toHaveBeenCalledWith({ idProducto: '501', cantidad: 2 });

    await act(async () => {
      result.current.updateItemFields('406', { telefono: '4281073036', referencia: 'REF-123' });
      result.current.toggleSelect('406');
    });

    await waitFor(() => {
      expect(mockCartApi.updateItem).toHaveBeenCalledWith({ idProducto: '406', seleccionado: false });
    });

    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(mockCartApi.updateItem).not.toHaveBeenCalledWith(
      expect.objectContaining({ telefono: '4281073036' }),
    );

    mockAuthState.isAuthenticated = false;
    rerender();
    await waitFor(() => {
      expect(result.current.totalItemsCount).toBe(0);
    });
    expect(mockCartApi.clearCart).not.toHaveBeenCalled();
  });
});
