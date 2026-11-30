import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/core/auth/AuthContext';
import { cartApi } from '@/modules/payments/data/cartApi';
import type { CarritoResponseDto, CatProductJsonDto } from '@/shared/types/api';

export interface CartItem {
  product: CatProductJsonDto;
  quantity: number;
  selected: boolean;
  telefono: string;
  referencia: string;
  montoVariable: string;
}

interface CartContextValue {
  items: CartItem[];
  loadingCart: boolean;
  totalItemsCount: number;
  totalUnitsCount: number;
  selectedItems: CartItem[];
  selectedUnitsCount: number;
  selectedTotal: number;
  getItemQuantity: (idProducto: string) => number;
  refreshCart: () => Promise<void>;
  addItem: (product: CatProductJsonDto) => void;
  incrementItem: (idProducto: string) => void;
  decrementItem: (idProducto: string) => void;
  setItemQuantity: (idProducto: string, quantity: number) => void;
  removeItem: (idProducto: string) => void;
  toggleSelect: (idProducto: string) => void;
  toggleSelectAll: (selected: boolean) => void;
  updateItemFields: (
    idProducto: string,
    patch: Partial<Pick<CartItem, 'telefono' | 'referencia' | 'montoVariable' | 'selected'>>,
  ) => void;
  removeItemsByIds: (ids: string[]) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const MAX_QUANTITY_PER_PRODUCT = 10;
const MONTO_DEBOUNCE_MS = 400;

export function supportsMultipleQuantity(product: CatProductJsonDto): boolean {
  return (
    product.tipoOperacionSugerido === 'GIFTCARD' ||
    product.tipoOperacionSugerido === 'COMPRA_PIN' ||
    product.idCatTipoServicio === '10' ||
    product.idCatTipoServicio === '11'
  );
}

export function getMaxCartQuantity(product: CatProductJsonDto): number {
  return supportsMultipleQuantity(product) ? MAX_QUANTITY_PER_PRODUCT : 1;
}

export function getCartUnitPrice(item: CartItem): number {
  const { product, montoVariable } = item;
  const esAbierto = Boolean(product.esMontoVariable) || product.tipoFront === '2' || !product.precio || product.precio === 0;
  if (esAbierto) {
    const parsed = Number(montoVariable || 0);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }
  return Number(product.precio || 0);
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loadingCart, setLoadingCart] = useState(false);

  const isAuthRef = useRef(isAuthenticated);
  isAuthRef.current = isAuthenticated;

  const itemsRef = useRef<CartItem[]>(items);
  itemsRef.current = items;

  const localFieldsRef = useRef<Record<string, { telefono: string; referencia: string }>>({});
  const pendingMontoRef = useRef<Record<string, string>>({});
  const montoTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const syncSeqRef = useRef(0);

  const cancelAllMontoTimers = useCallback(() => {
    Object.values(montoTimersRef.current).forEach((timer) => clearTimeout(timer));
    montoTimersRef.current = {};
    pendingMontoRef.current = {};
  }, []);

  const applyServerCart = useCallback((dto: CarritoResponseDto | null | undefined) => {
    const serverItems = dto?.items ?? [];
    const nextLocalFields: Record<string, { telefono: string; referencia: string }> = {};

    const mapped: CartItem[] = serverItems.map((srv) => {
      const idProd = srv.product.idProducto;
      const local = localFieldsRef.current[idProd];
      if (local) {
        nextLocalFields[idProd] = local;
      }
      const pendingMonto = pendingMontoRef.current[idProd];
      const maxQty = getMaxCartQuantity(srv.product);
      return {
        product: srv.product,
        quantity: Math.min(maxQty, Math.max(1, srv.quantity)),
        selected: Boolean(srv.selected),
        telefono: local?.telefono ?? '',
        referencia: local?.referencia ?? '',
        montoVariable: pendingMonto !== undefined ? pendingMonto : (srv.montoVariable ?? ''),
      };
    });

    localFieldsRef.current = nextLocalFields;
    setItems(mapped);
  }, []);

  const refreshCart = useCallback(async () => {
    if (!isAuthRef.current) {
      setItems([]);
      return;
    }
    const seq = ++syncSeqRef.current;
    setLoadingCart(true);
    try {
      const dto = await cartApi.getMyCart();
      if (isAuthRef.current && seq === syncSeqRef.current) {
        applyServerCart(dto);
      }
    } catch {
    } finally {
      if (seq === syncSeqRef.current) {
        setLoadingCart(false);
      }
    }
  }, [applyServerCart]);

  useEffect(() => {
    if (!isAuthenticated) {
      syncSeqRef.current += 1;
      cancelAllMontoTimers();
      localFieldsRef.current = {};
      setItems([]);
      setLoadingCart(false);
      return;
    }
    void refreshCart();
  }, [isAuthenticated, refreshCart, cancelAllMontoTimers]);

  useEffect(() => {
    return () => {
      Object.values(montoTimersRef.current).forEach((timer) => clearTimeout(timer));
    };
  }, []);

  const syncMutation = useCallback(
    (requestFn: () => Promise<CarritoResponseDto>) => {
      if (!isAuthRef.current) return;
      const seq = ++syncSeqRef.current;
      void requestFn()
        .then((dto) => {
          if (isAuthRef.current && seq === syncSeqRef.current && dto) {
            applyServerCart(dto);
          }
        })
        .catch(() => {
          if (isAuthRef.current && seq === syncSeqRef.current) {
            void refreshCart();
          }
        });
    },
    [applyServerCart, refreshCart],
  );

  const addItem = useCallback(
    (product: CatProductJsonDto) => {
      const maxQty = getMaxCartQuantity(product);
      const existing = itemsRef.current.find((i) => i.product.idProducto === product.idProducto);
      setItems((prev) => {
        const found = prev.find((i) => i.product.idProducto === product.idProducto);
        if (found) {
          return prev.map((i) =>
            i.product.idProducto === product.idProducto
              ? {
                  ...i,
                  selected: true,
                  quantity: Math.min(maxQty, i.quantity + 1),
                }
              : i,
          );
        }
        return [
          ...prev,
          {
            product,
            quantity: 1,
            selected: true,
            telefono: localFieldsRef.current[product.idProducto]?.telefono ?? '',
            referencia: localFieldsRef.current[product.idProducto]?.referencia ?? '',
            montoVariable: '',
          },
        ];
      });
      if (!existing || existing.quantity < maxQty || !existing.selected) {
        syncMutation(() => cartApi.addItem(product.idProducto, 1));
      }
    },
    [syncMutation],
  );

  const setItemQuantity = useCallback(
    (idProducto: string, quantity: number) => {
      const current = itemsRef.current.find((i) => i.product.idProducto === idProducto);
      const maxQty = current ? getMaxCartQuantity(current.product) : MAX_QUANTITY_PER_PRODUCT;
      const clamped = quantity <= 0 ? 0 : Math.min(maxQty, Math.max(1, Math.floor(quantity)));
      setItems((prev) => {
        if (clamped <= 0) {
          delete localFieldsRef.current[idProducto];
          return prev.filter((i) => i.product.idProducto !== idProducto);
        }
        return prev.map((i) => {
          if (i.product.idProducto !== idProducto) return i;
          const itemMax = getMaxCartQuantity(i.product);
          return { ...i, quantity: Math.min(itemMax, Math.max(1, clamped)) };
        });
      });
      if (clamped <= 0) {
        syncMutation(() => cartApi.removeItems([idProducto]));
      } else {
        syncMutation(() => cartApi.updateItem({ idProducto, cantidad: clamped }));
      }
    },
    [syncMutation],
  );

  const incrementItem = useCallback(
    (idProducto: string) => {
      const current = itemsRef.current.find((i) => i.product.idProducto === idProducto);
      if (!current) return;
      const maxQty = getMaxCartQuantity(current.product);
      if (current.quantity >= maxQty) {
        return;
      }
      const nextQty = Math.min(maxQty, current.quantity + 1);
      setItems((prev) =>
        prev.map((i) =>
          i.product.idProducto === idProducto
            ? { ...i, quantity: Math.min(getMaxCartQuantity(i.product), i.quantity + 1) }
            : i,
        ),
      );
      syncMutation(() => cartApi.updateItem({ idProducto, cantidad: nextQty }));
    },
    [syncMutation],
  );

  const decrementItem = useCallback(
    (idProducto: string) => {
      const current = itemsRef.current.find((i) => i.product.idProducto === idProducto);
      const nextQty = (current?.quantity ?? 1) - 1;
      setItems((prev) =>
        prev
          .map((i) => (i.product.idProducto === idProducto ? { ...i, quantity: i.quantity - 1 } : i))
          .filter((i) => i.quantity > 0),
      );
      if (nextQty <= 0) {
        delete localFieldsRef.current[idProducto];
        syncMutation(() => cartApi.removeItems([idProducto]));
      } else {
        syncMutation(() => cartApi.updateItem({ idProducto, cantidad: nextQty }));
      }
    },
    [syncMutation],
  );

  const removeItem = useCallback(
    (idProducto: string) => {
      delete localFieldsRef.current[idProducto];
      if (montoTimersRef.current[idProducto]) {
        clearTimeout(montoTimersRef.current[idProducto]);
        delete montoTimersRef.current[idProducto];
      }
      delete pendingMontoRef.current[idProducto];
      setItems((prev) => prev.filter((i) => i.product.idProducto !== idProducto));
      syncMutation(() => cartApi.removeItems([idProducto]));
    },
    [syncMutation],
  );

  const toggleSelect = useCallback(
    (idProducto: string) => {
      const current = itemsRef.current.find((i) => i.product.idProducto === idProducto);
      const nextSelected = current ? !current.selected : true;
      setItems((prev) =>
        prev.map((i) => (i.product.idProducto === idProducto ? { ...i, selected: !i.selected } : i)),
      );
      syncMutation(() => cartApi.updateItem({ idProducto, seleccionado: nextSelected }));
    },
    [syncMutation],
  );

  const toggleSelectAll = useCallback(
    (selected: boolean) => {
      setItems((prev) => prev.map((i) => ({ ...i, selected })));
      syncMutation(() => cartApi.selectAll(selected));
    },
    [syncMutation],
  );

  const updateItemFields = useCallback(
    (
      idProducto: string,
      patch: Partial<Pick<CartItem, 'telefono' | 'referencia' | 'montoVariable' | 'selected'>>,
    ) => {
      if (patch.telefono !== undefined || patch.referencia !== undefined) {
        const prevLocal = localFieldsRef.current[idProducto] ?? { telefono: '', referencia: '' };
        localFieldsRef.current[idProducto] = {
          telefono: patch.telefono !== undefined ? patch.telefono : prevLocal.telefono,
          referencia: patch.referencia !== undefined ? patch.referencia : prevLocal.referencia,
        };
      }

      setItems((prev) =>
        prev.map((i) => (i.product.idProducto === idProducto ? { ...i, ...patch } : i)),
      );

      if (patch.selected !== undefined) {
        syncMutation(() => cartApi.updateItem({ idProducto, seleccionado: patch.selected }));
      }

      if (patch.montoVariable !== undefined) {
        const val = patch.montoVariable;
        pendingMontoRef.current[idProducto] = val;
        if (montoTimersRef.current[idProducto]) {
          clearTimeout(montoTimersRef.current[idProducto]);
        }
        montoTimersRef.current[idProducto] = setTimeout(() => {
          delete montoTimersRef.current[idProducto];
          delete pendingMontoRef.current[idProducto];
          syncMutation(() => cartApi.updateItem({ idProducto, montoVariable: val }));
        }, MONTO_DEBOUNCE_MS);
      }
    },
    [syncMutation],
  );

  const removeItemsByIds = useCallback(
    (ids: string[]) => {
      const cleanIds = ids.filter((id) => Boolean(id));
      if (cleanIds.length === 0) return;
      const idSet = new Set(cleanIds);
      for (const id of cleanIds) {
        delete localFieldsRef.current[id];
        if (montoTimersRef.current[id]) {
          clearTimeout(montoTimersRef.current[id]);
          delete montoTimersRef.current[id];
        }
        delete pendingMontoRef.current[id];
      }
      setItems((prev) => prev.filter((i) => !idSet.has(i.product.idProducto)));
      syncMutation(() => cartApi.removeItems(cleanIds));
    },
    [syncMutation],
  );

  const clearCart = useCallback(() => {
    cancelAllMontoTimers();
    localFieldsRef.current = {};
    setItems([]);
    syncMutation(() => cartApi.clearCart());
  }, [cancelAllMontoTimers, syncMutation]);

  const getItemQuantity = useCallback(
    (idProducto: string) => items.find((i) => i.product.idProducto === idProducto)?.quantity ?? 0,
    [items],
  );

  const value = useMemo<CartContextValue>(() => {
    const selectedItems = items.filter((i) => i.selected);
    const totalUnitsCount = items.reduce((acc, i) => acc + i.quantity, 0);
    const selectedUnitsCount = selectedItems.reduce((acc, i) => acc + i.quantity, 0);
    const selectedTotal = selectedItems.reduce(
      (acc, i) => acc + getCartUnitPrice(i) * i.quantity,
      0,
    );
    return {
      items,
      loadingCart,
      totalItemsCount: items.length,
      totalUnitsCount,
      selectedItems,
      selectedUnitsCount,
      selectedTotal,
      getItemQuantity,
      refreshCart,
      addItem,
      incrementItem,
      decrementItem,
      setItemQuantity,
      removeItem,
      toggleSelect,
      toggleSelectAll,
      updateItemFields,
      removeItemsByIds,
      clearCart,
    };
  }, [
    items,
    loadingCart,
    getItemQuantity,
    refreshCart,
    addItem,
    incrementItem,
    decrementItem,
    setItemQuantity,
    removeItem,
    toggleSelect,
    toggleSelectAll,
    updateItemFields,
    removeItemsByIds,
    clearCart,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart debe utilizarse dentro de CartProvider');
  }
  return ctx;
}
