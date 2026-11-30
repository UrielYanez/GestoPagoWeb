import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

if (!globalThis.CSS || typeof globalThis.CSS.escape !== 'function') {
  Object.defineProperty(globalThis, 'CSS', {
    value: { escape: (v: string) => v },
    writable: true,
    configurable: true,
  });
}
import { CartProvider } from '@/core/cart/CartContext';
import { PaymentCheckoutPage } from '@/modules/payments/presentation/PaymentCheckoutPage';
import type { CarritoResponseDto, CatProductJsonDto } from '@/shared/types/api';

vi.mock('@/core/auth/AuthContext', () => ({
  useAuth: () => ({
    isAuthenticated: true,
    session: { correo: 'cliente@gestopago.mx', rol: 'CLIENTE', nombreCliente: 'Uriel Yáñez' },
    refreshSession: vi.fn().mockResolvedValue(undefined),
  }),
}));

const mockCartApi = vi.hoisted(() => ({
  getMyCart: vi.fn(),
  addItem: vi.fn(),
  updateItem: vi.fn(),
  selectAll: vi.fn(),
  removeItems: vi.fn(),
  clearCart: vi.fn(),
}));

const mockAccountsApi = vi.hoisted(() => ({
  getMyAccounts: vi.fn(),
}));

const mockPaymentsApi = vi.hoisted(() => ({
  processCart: vi.fn(),
}));

vi.mock('@/modules/payments/data/cartApi', () => ({
  cartApi: mockCartApi,
}));

vi.mock('@/modules/accounts/data/accountsApi', () => ({
  accountsApi: mockAccountsApi,
}));

vi.mock('@/modules/payments/data/paymentsApi', () => ({
  paymentsApi: mockPaymentsApi,
}));

const giftXbox: CatProductJsonDto = {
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

const giftNetflix: CatProductJsonDto = {
  idProducto: '502',
  idServicio: '202',
  servicio: 'Netflix',
  producto: 'Netflix $200',
  precio: 200,
  idCatTipoServicio: '11',
  nombreCategoria: 'Entretenimiento y Gift Cards',
  tipoFront: '1',
  tipoOperacionSugerido: 'GIFTCARD',
  status: 'ACTIVE',
};

const recargaTelcel: CatProductJsonDto = {
  idProducto: '406',
  idServicio: '133',
  servicio: 'Telcel',
  producto: 'Amigo Sin Límite $100',
  precio: 100,
  idCatTipoServicio: '2',
  nombreCategoria: 'Recargas Telcel',
  tipoFront: '1',
  tipoOperacionSugerido: 'RECARGA',
  status: 'ACTIVE',
};

function makeCart(xboxSelected: boolean, netflixSelected: boolean): CarritoResponseDto {
  const items = [
    { product: giftXbox, quantity: 1, selected: xboxSelected, montoVariable: '' },
    { product: giftNetflix, quantity: 1, selected: netflixSelected, montoVariable: '' },
  ];
  const selectedTotal = (xboxSelected ? 300 : 0) + (netflixSelected ? 200 : 0);
  const selectedUnitsCount = (xboxSelected ? 1 : 0) + (netflixSelected ? 1 : 0);
  return {
    items,
    totalItemsCount: 2,
    totalUnitsCount: 2,
    selectedUnitsCount,
    selectedTotal,
  };
}

describe('PaymentCheckoutPage selección parcial de carrito', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAccountsApi.getMyAccounts.mockResolvedValue([
      { id: 1, numeroCuenta: '5734100099', saldo: 5000, estatus: 'ACTIVA', clienteId: 1 },
    ]);
    mockCartApi.getMyCart.mockResolvedValue(makeCart(true, true));
    mockCartApi.updateItem.mockResolvedValue(makeCart(true, false));
    mockCartApi.selectAll.mockResolvedValue(makeCart(false, false));
    mockPaymentsApi.processCart.mockResolvedValue({
      numeroCuenta: '5734100099',
      totalSolicitados: 1,
      totalExitosos: 1,
      totalRechazados: 0,
      totalPendientes: 0,
      montoCobrado: 300,
      montoReembolsado: 0,
      nuevoSaldoCuenta: 4700,
      resultados: [
        {
          idProducto: '501',
          nombreProducto: 'Xbox $300',
          nombreServicio: 'Xbox',
          indiceUnidad: 1,
          monto: 300,
          estado: 'EXITOSA',
          upc: 'UPC123',
          numAutorizacion: 'AUT99',
          mensaje: 'Operación realizada con éxito',
          reembolsado: false,
        },
      ],
    });
  });

  it('permite deseleccionar un producto con el Checkbox de HeroUI y procesar el pago solo por los seleccionados', async () => {
    render(
      <MemoryRouter>
        <CartProvider>
          <PaymentCheckoutPage />
        </CartProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Seleccionar todos (2 de 2 productos)')).toBeTruthy();
    });

    const netflixCheckbox = screen.getByRole('checkbox', { name: /Seleccionar Netflix \$200/i });
    fireEvent.click(netflixCheckbox);

    await waitFor(() => {
      expect(mockCartApi.updateItem).toHaveBeenCalledWith({
        idProducto: '502',
        seleccionado: false,
      });
    });

    await waitFor(() => {
      expect(screen.getByText('Seleccionar todos (1 de 2 productos)')).toBeTruthy();
    });

    const otpInput = document.querySelector('input[data-input-otp="true"]') as HTMLInputElement;
    expect(otpInput).toBeTruthy();
    fireEvent.change(otpInput, { target: { value: '123456' } });

    const payBtn = screen.getByRole('button', { name: /Autorizar y pagar \(\$300\.00\)/i });
    fireEvent.click(payBtn);

    const confirmBtn = await screen.findByRole('button', { name: 'Autorizar y pagar' });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(mockPaymentsApi.processCart).toHaveBeenCalledTimes(1);
    });

    expect(mockPaymentsApi.processCart).toHaveBeenCalledWith(
      expect.objectContaining({
        numeroCuenta: '5734100099',
        pin: '123456',
        items: [
          expect.objectContaining({
            idProducto: '501',
            cantidad: 1,
          }),
        ],
      }),
    );

    const closeOutcomeBtn = await screen.findByRole('button', { name: 'Entendido' });
    fireEvent.click(closeOutcomeBtn);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    const selectAllCheckbox = screen.getByRole('checkbox', { name: /Seleccionar todos/i });
    fireEvent.click(selectAllCheckbox);
    await waitFor(() => {
      expect(mockCartApi.selectAll).toHaveBeenCalled();
    });
  });

  it('oculta selector de cantidad en recargas y lo mantiene en Gift Cards (Opción A)', async () => {
    mockCartApi.getMyCart.mockResolvedValue({
      items: [
        { product: recargaTelcel, quantity: 1, selected: true, montoVariable: '' },
        { product: giftXbox, quantity: 2, selected: true, montoVariable: '' },
      ],
      totalItemsCount: 2,
      totalUnitsCount: 3,
      selectedUnitsCount: 3,
      selectedTotal: 700,
    });

    render(
      <MemoryRouter>
        <CartProvider>
          <PaymentCheckoutPage />
        </CartProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Amigo Sin Límite $100')).toBeTruthy();
    });

    expect(screen.getByText('1 unidad')).toBeTruthy();
    expect(screen.getByText('1 por operación')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Aumentar cantidad' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Disminuir cantidad' })).toHaveLength(1);
  });
});
