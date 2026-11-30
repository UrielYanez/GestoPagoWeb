import {
  Alert,
  Button,
  Card,
  Input,
  Label,
  ListBox,
  Modal,
  Select,
  Switch,
  Tabs,
  TextField,
  toast,
} from '@heroui/react';
import { Info, Minus, Plus, Search, ShoppingBag, ShoppingCart, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supportsMultipleQuantity, useCart } from '@/core/cart/CartContext';
import { extractApiError } from '@/core/http/apiClient';
import { validatePriceRange } from '@/core/validation/validators';
import { catalogApi } from '@/modules/catalog/data/catalogApi';
import { EmptyState } from '@/shared/components/EmptyState';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { ServiceLogo } from '@/shared/components/ServiceLogo';
import { StatusBadge } from '@/shared/components/StatusBadge';
import type { CatalogoFiltrosResponseDto, CatProductJsonDto } from '@/shared/types/api';
import { formatCurrency } from '@/shared/utils/format';

export function CatalogPage() {
  const navigate = useNavigate();
  const { addItem, incrementItem, decrementItem, removeItem, getItemQuantity, totalItemsCount } = useCart();

  const [facets, setFacets] = useState<CatalogoFiltrosResponseDto | null>(null);
  const [products, setProducts] = useState<CatProductJsonDto[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [busqueda, setBusqueda] = useState('');
  const [tipoOperacion, setTipoOperacion] = useState<string>('TODOS');
  const [categoria, setCategoria] = useState<string>('');
  const [proveedor, setProveedor] = useState<string>('');
  const [precioMin, setPrecioMin] = useState('');
  const [precioMax, setPrecioMax] = useState('');
  const [soloMontoAbierto, setSoloMontoAbierto] = useState(false);
  const [ordenarPor, setOrdenarPor] = useState('NOMBRE_ASC');
  const [page, setPage] = useState(0);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [detailProduct, setDetailProduct] = useState<CatProductJsonDto | null>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      catalogApi
        .getFilters({
          busqueda: busqueda.trim() || undefined,
          tipoOperacion: tipoOperacion !== 'TODOS' ? tipoOperacion : undefined,
          idCatTipoServicio: categoria || undefined,
          proveedor: proveedor || undefined,
          soloMontoAbierto: soloMontoAbierto || undefined,
        })
        .then((data) => {
          if (!active) return;
          setFacets(data);
          if (categoria && !data.categorias.some((c) => c.idCatTipoServicio === categoria)) {
            setCategoria('');
          }
          if (
            proveedor &&
            !data.proveedores.some((p) => p.nombre.toLowerCase() === proveedor.toLowerCase())
          ) {
            setProveedor('');
          }
        })
        .catch(() => {});
    }, 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [busqueda, tipoOperacion, categoria, proveedor, soloMontoAbierto]);

  const priceRangeError = validatePriceRange(precioMin, precioMax);

  const fetchProducts = useCallback(async () => {
    if (priceRangeError) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await catalogApi.searchProducts({
        busqueda: busqueda.trim() || undefined,
        tipoOperacion: tipoOperacion !== 'TODOS' ? tipoOperacion : undefined,
        idCatTipoServicio: categoria || undefined,
        proveedor: proveedor || undefined,
        precioMin: precioMin.trim() ? Number(precioMin) : undefined,
        precioMax: precioMax.trim() ? Number(precioMax) : undefined,
        soloMontoAbierto: soloMontoAbierto || undefined,
        ordenarPor,
        page,
        size: 18,
      });
      setProducts(res.contenido || []);
      setTotalElements(res.totalElementos || 0);
      setTotalPages(res.totalPaginas || 0);
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [busqueda, tipoOperacion, categoria, proveedor, precioMin, precioMax, soloMontoAbierto, ordenarPor, page, priceRangeError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchProducts();
    }, 220);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  const resetFilters = () => {
    setBusqueda('');
    setTipoOperacion('TODOS');
    setCategoria('');
    setProveedor('');
    setPrecioMin('');
    setPrecioMax('');
    setSoloMontoAbierto(false);
    setOrdenarPor('NOMBRE_ASC');
    setPage(0);
  };

  const handleAddToCart = (prod: CatProductJsonDto) => {
    addItem(prod);
    toast.success('Agregado al carrito', {
      description: `${prod.servicio} · ${prod.producto}`,
    });
  };

  const handleGoPay = (prod: CatProductJsonDto) => {
    addItem(prod);
    navigate('/pagar');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Catálogo de productos y servicios</h1>
          <p className="text-sm text-[var(--muted)]">
            Explora recargas, tarjetas de regalo y pago de servicios disponibles ({totalElements} resultados).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {totalItemsCount > 0 && (
            <Button type="button" variant="primary" size="sm" onPress={() => navigate('/pagar')}>
              <ShoppingCart className="h-4 w-4" />
              Ir al carrito ({totalItemsCount})
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" onPress={resetFilters}>
            <SlidersHorizontal className="h-4 w-4" />
            Limpiar filtros
          </Button>
        </div>
      </div>

      <Card className="border border-[var(--border)] bg-[var(--surface)]">
        <Card.Content className="space-y-4 p-4 sm:p-5">
          <Tabs
            selectedKey={tipoOperacion}
            onSelectionChange={(k) => {
              setTipoOperacion(String(k));
              setPage(0);
            }}
          >
            <Tabs.ListContainer>
              <Tabs.List aria-label="Tipo de producto">
                <Tabs.Tab id="TODOS">
                  Todos
                  <Tabs.Indicator />
                </Tabs.Tab>
                <Tabs.Tab id="RECARGA">
                  Recargas
                  <Tabs.Indicator />
                </Tabs.Tab>
                <Tabs.Tab id="GIFTCARD">
                  Gift Cards / Pines
                  <Tabs.Indicator />
                </Tabs.Tab>
                <Tabs.Tab id="PAGO_SERVICIO">
                  Pago de Servicios
                  <Tabs.Indicator />
                </Tabs.Tab>
              </Tabs.List>
            </Tabs.ListContainer>
          </Tabs>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            <TextField fullWidth variant="secondary">
              <Label>Buscar producto o compañía</Label>
              <div className="relative w-full">
                <Input
                  value={busqueda}
                  placeholder="Ej. Telcel, Netflix, CFE..."
                  className="w-full pr-10"
                  onChange={(e) => {
                    setBusqueda(e.target.value);
                    setPage(0);
                  }}
                />
                <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              </div>
            </TextField>

            <Select
              fullWidth
              placeholder="Todas las categorías"
              variant="secondary"
              selectedKey={categoria || 'ALL'}
              onSelectionChange={(k) => {
                const v = String(k || '');
                setCategoria(v === 'ALL' ? '' : v);
                setPage(0);
              }}
            >
              <Label>Categoría</Label>
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="ALL" textValue="Todas las categorías">
                    Todas las categorías
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                  {(facets?.categorias || []).map((c) => (
                    <ListBox.Item key={c.idCatTipoServicio} id={c.idCatTipoServicio} textValue={c.nombre}>
                      {c.nombre} ({c.total})
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>

            <Select
              fullWidth
              placeholder="Todos los proveedores"
              variant="secondary"
              selectedKey={proveedor || 'ALL'}
              onSelectionChange={(k) => {
                const v = String(k || '');
                setProveedor(v === 'ALL' ? '' : v);
                setPage(0);
              }}
            >
              <Label>Proveedor / Compañía</Label>
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="ALL" textValue="Todos los proveedores">
                    Todos los proveedores
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                  {(facets?.proveedores || []).map((p) => (
                    <ListBox.Item key={p.nombre} id={p.nombre} textValue={p.nombre}>
                      {p.nombre} ({p.total})
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>

            <Select
              fullWidth
              variant="secondary"
              selectedKey={ordenarPor}
              onSelectionChange={(k) => {
                setOrdenarPor(String(k || 'NOMBRE_ASC'));
                setPage(0);
              }}
            >
              <Label>Ordenar por</Label>
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="NOMBRE_ASC" textValue="Nombre (A-Z)">
                    Nombre (A-Z)
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                  <ListBox.Item id="PRECIO_ASC" textValue="Menor precio">
                    Menor precio
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                  <ListBox.Item id="PRECIO_DESC" textValue="Mayor precio">
                    Mayor precio
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                  <ListBox.Item id="PROVEEDOR_ASC" textValue="Proveedor (A-Z)">
                    Proveedor (A-Z)
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                </ListBox>
              </Select.Popover>
            </Select>
          </div>

          <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
            <TextField isDisabled={soloMontoAbierto} variant="secondary">
              <Label>Precio mínimo (MXN)</Label>
              <Input
                type="number"
                min={0}
                placeholder={facets ? String(facets.precioMinimo) : '0'}
                value={precioMin}
                onChange={(e) => {
                  setPrecioMin(e.target.value);
                  setPage(0);
                }}
              />
            </TextField>

            <TextField isDisabled={soloMontoAbierto} variant="secondary">
              <Label>Precio máximo (MXN)</Label>
              <Input
                type="number"
                min={0}
                placeholder={facets ? String(facets.precioMaximo) : '5000'}
                value={precioMax}
                onChange={(e) => {
                  setPrecioMax(e.target.value);
                  setPage(0);
                }}
              />
            </TextField>

            <div className="flex h-10 items-center">
              <Switch
                isSelected={soloMontoAbierto}
                onChange={(val) => {
                  setSoloMontoAbierto(val);
                  if (val) {
                    setPrecioMin('');
                    setPrecioMax('');
                  }
                  setPage(0);
                }}
              >
                <Switch.Content className="inline-flex cursor-pointer items-center gap-2.5">
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                  <Label className="cursor-pointer">Solo monto abierto / recibo variable</Label>
                </Switch.Content>
              </Switch>
            </div>
          </div>
          {priceRangeError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">{priceRangeError}</p>
          )}
        </Card.Content>
      </Card>

      {errorMsg && (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Catálogo no disponible momentáneamente</Alert.Title>
            <Alert.Description>{errorMsg}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      {loading ? (
        <LoadingScreen message="Cargando catálogo..." />
      ) : products.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="No hay productos que coincidan con tus filtros"
          description="Ajusta el rango de precio, proveedor o categoría para ver más opciones."
          action={
            <Button variant="outline" onPress={resetFilters}>
              Mostrar todo el catálogo
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => {
              const esAbierto = Boolean(p.esMontoVariable) || p.tipoFront === '2' || !p.precio || p.precio === 0;
              const qtyInCart = getItemQuantity(p.idProducto);
              return (
                <Card
                  key={p.idProducto}
                  className={`border bg-[var(--surface)] transition-colors ${
                    qtyInCart > 0 ? 'border-[#FFC93C]' : 'border-[var(--border)]'
                  }`}
                >
                  <Card.Header className="flex flex-row items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-3">
                      <ServiceLogo src={p.imagenUrl} alt={p.servicio} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                          {p.servicio}
                        </p>
                        <Card.Title className="mt-0.5 truncate text-base">{p.producto}</Card.Title>
                        <Card.Description className="truncate">{p.nombreCategoria}</Card.Description>
                      </div>
                    </div>
                    <StatusBadge status={p.tipoOperacionSugerido} />
                  </Card.Header>
                  <Card.Content className="flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-[var(--muted)]">Precio / Modalidad</p>
                        {qtyInCart > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFC93C]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#8A6400] dark:text-[#FFC93C]">
                            <ShoppingCart className="h-3 w-3" />
                            {supportsMultipleQuantity(p) ? `En carrito (x${qtyInCart})` : 'En carrito'}
                          </span>
                        )}
                      </div>
                      <p className="text-xl font-bold">
                        {esAbierto ? 'Monto variable' : formatCurrency(p.precio)}
                      </p>
                      {p.tipoFront === '2' && p.precio !== undefined && p.precio > 0 && (
                        <p className="text-xs text-[var(--muted)]">Comisión ref: {formatCurrency(p.precio)}</p>
                      )}
                      {p.etiquetaReferencia && (
                        <p className="truncate text-xs text-[var(--muted)]">Req: {p.etiquetaReferencia}</p>
                      )}
                    </div>

                    {qtyInCart > 0 ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onPress={() => setDetailProduct(p)}
                        >
                          <Info className="h-4 w-4" />
                        </Button>
                        {supportsMultipleQuantity(p) ? (
                          <div className="flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              isIconOnly
                              aria-label="Disminuir cantidad"
                              onPress={() => decrementItem(p.idProducto)}
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </Button>
                            <span className="min-w-7 text-center font-mono text-xs font-bold">
                              {qtyInCart}
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              isIconOnly
                              aria-label="Aumentar cantidad"
                              isDisabled={qtyInCart >= 10}
                              onPress={() => incrementItem(p.idProducto)}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            isIconOnly
                            aria-label="Quitar del carrito"
                            onPress={() => removeItem(p.idProducto)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-500" />
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          className="flex-1"
                          onPress={() => navigate('/pagar')}
                        >
                          <ShoppingCart className="h-4 w-4" />
                          Ver carrito
                        </Button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onPress={() => setDetailProduct(p)}
                        >
                          <Info className="h-4 w-4" />
                          Ficha
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          fullWidth
                          onPress={() => handleAddToCart(p)}
                        >
                          <ShoppingCart className="h-4 w-4" />
                          Agregar
                        </Button>
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          onPress={() => handleGoPay(p)}
                        >
                          Comprar
                        </Button>
                      </div>
                    )}
                  </Card.Content>
                </Card>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-[var(--muted)]">
                Página {page + 1} de {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  isDisabled={page === 0}
                  onPress={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Anterior
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  isDisabled={page + 1 >= totalPages}
                  onPress={() => setPage((p) => p + 1)}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        isOpen={detailProduct !== null}
        onOpenChange={(open) => {
          if (!open) setDetailProduct(null);
        }}
      >
        <Modal.Backdrop>
          <Modal.Container size="md" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header className="flex flex-row items-center gap-3">
                <ServiceLogo src={detailProduct?.imagenUrl} alt={detailProduct?.servicio || ''} size="md" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase text-[var(--muted)]">{detailProduct?.servicio}</p>
                  <Modal.Heading>{detailProduct?.producto}</Modal.Heading>
                </div>
              </Modal.Header>
              <Modal.Body className="space-y-3 text-sm">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--surface-secondary)] p-3">
                  <div>
                    <span className="text-xs text-[var(--muted)]">Proveedor</span>
                    <p className="font-semibold">{detailProduct?.servicio}</p>
                  </div>
                  <div>
                    <span className="text-xs text-[var(--muted)]">Categoría</span>
                    <p className="font-semibold">{detailProduct?.nombreCategoria}</p>
                  </div>
                  <div>
                    <span className="text-xs text-[var(--muted)]">ID Producto / Servicio</span>
                    <p className="font-mono text-xs">
                      {detailProduct?.idProducto} / {detailProduct?.idServicio}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-[var(--muted)]">Precio / Modalidad</span>
                    <p className="font-semibold">
                      {detailProduct?.esMontoVariable || detailProduct?.tipoFront === '2' || !detailProduct?.precio
                        ? 'Monto variable ($5 - $25,000)'
                        : formatCurrency(detailProduct.precio)}
                    </p>
                    {detailProduct?.tipoFront === '2' && detailProduct?.precio && detailProduct.precio > 0 && (
                      <p className="text-xs text-[var(--muted)]">Comisión ref: {formatCurrency(detailProduct.precio)}</p>
                    )}
                  </div>
                  {detailProduct?.etiquetaReferencia && (
                    <div className="col-span-2">
                      <span className="text-xs text-[var(--muted)]">Dato requerido en caja</span>
                      <p className="font-medium">{detailProduct.etiquetaReferencia}</p>
                    </div>
                  )}
                </div>
                {detailProduct?.imagenAyudaUrl && (
                  <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-white p-3">
                    <p className="text-xs font-semibold text-[#2B2D31]">Guía visual de referencia / recibo</p>
                    <img
                      src={detailProduct.imagenAyudaUrl}
                      alt={`Guía de referencia para ${detailProduct.servicio}`}
                      loading="lazy"
                      onError={(e) => {
                        const parent = e.currentTarget.parentElement;
                        if (parent) parent.style.display = 'none';
                      }}
                      className="max-h-56 w-full rounded-lg object-contain"
                    />
                  </div>
                )}
                {detailProduct?.legend && (
                  <Alert status="accent">
                    <Alert.Indicator />
                    <Alert.Content>
                      <Alert.Title>Instrucciones del proveedor</Alert.Title>
                      <Alert.Description>{detailProduct.legend}</Alert.Description>
                    </Alert.Content>
                  </Alert>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button type="button" variant="outline" onPress={() => setDetailProduct(null)}>
                  Cerrar
                </Button>
                {detailProduct && (
                  <Button
                    type="button"
                    variant="primary"
                    onPress={() => {
                      const prod = detailProduct;
                      setDetailProduct(null);
                      handleGoPay(prod);
                    }}
                  >
                    Ir a pagar
                  </Button>
                )}
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  );
}
