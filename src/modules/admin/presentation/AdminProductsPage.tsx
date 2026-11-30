import {
  Alert,
  Button,
  Card,
  Checkbox,
  FieldError,
  Input,
  Label,
  ListBox,
  Modal,
  Select,
  Switch,
  TextField,
  toast,
} from '@heroui/react';
import { CheckSquare, CopyPlus, Pencil, Plus, Power, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '@/core/http/apiClient';
import { CATEGORIAS_GESTOPAGO, validateAdminProductForm, type ValidationErrors } from '@/core/validation/validators';
import { adminApi } from '@/modules/admin/data/adminApi';
import { catalogApi } from '@/modules/catalog/data/catalogApi';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { StatusBadge } from '@/shared/components/StatusBadge';
import type { CatalogoFiltrosResponseDto, CatProductJsonDto, ProductStatus } from '@/shared/types/api';
import { formatCurrency } from '@/shared/utils/format';

interface ProductFormState {
  isEdit: boolean;
  idProducto: string;
  idServicio: string;
  servicio: string;
  producto: string;
  precio: string;
  idCatTipoServicio: string;
  tipoFront: string;
  tipoReferencia: string;
  hasDigitoVerificador: boolean;
  showAyuda: boolean;
  legend: string;
  status: ProductStatus;
}

const EMPTY_PRODUCT: ProductFormState = {
  isEdit: false,
  idProducto: '',
  idServicio: '',
  servicio: '',
  producto: '',
  precio: '0',
  idCatTipoServicio: '1',
  tipoFront: '1',
  tipoReferencia: '',
  hasDigitoVerificador: false,
  showAyuda: false,
  legend: '',
  status: 'ACTIVE',
};

export function AdminProductsPage() {
  const [products, setProducts] = useState<CatProductJsonDto[]>([]);
  const [filtersMeta, setFiltersMeta] = useState<CatalogoFiltrosResponseDto | null>(null);

  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState<'TODOS' | 'ACTIVE' | 'INACTIVE'>('TODOS');
  const [tipoOperacion, setTipoOperacion] = useState('');
  const [idCatTipoServicio, setIdCatTipoServicio] = useState('');
  const [proveedor, setProveedor] = useState('');
  const [soloMontoAbierto, setSoloMontoAbierto] = useState(false);
  const [precioMin, setPrecioMin] = useState('');
  const [precioMax, setPrecioMax] = useState('');
  const [ordenarPor, setOrdenarPor] = useState('NOMBRE_ASC');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_PRODUCT);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CatProductJsonDto | null>(null);
  const [syncConfirmOpen, setSyncConfirmOpen] = useState(false);

  useEffect(() => {
    void catalogApi
      .getFilters({ incluirInactivos: true })
      .then(setFiltersMeta)
      .catch(() => undefined);
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await catalogApi.searchProducts({
        busqueda: busqueda.trim() || undefined,
        incluirInactivos: true,
        estado: estadoFiltro,
        tipoOperacion: tipoOperacion || undefined,
        idCatTipoServicio: idCatTipoServicio || undefined,
        proveedor: proveedor || undefined,
        soloMontoAbierto: soloMontoAbierto || undefined,
        precioMin: precioMin.trim() ? Number(precioMin) : undefined,
        precioMax: precioMax.trim() ? Number(precioMax) : undefined,
        ordenarPor,
        page,
        size: 15,
      });
      setProducts(res.contenido || []);
      setTotalPages(res.totalPaginas || 0);
      setTotalElements(res.totalElementos || 0);
      setSelectedIds(new Set());
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [
    busqueda,
    estadoFiltro,
    tipoOperacion,
    idCatTipoServicio,
    proveedor,
    soloMontoAbierto,
    precioMin,
    precioMax,
    ordenarPor,
    page,
  ]);

  useEffect(() => {
    const t = setTimeout(() => void loadProducts(), 200);
    return () => clearTimeout(t);
  }, [loadProducts]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const valErrs = validateAdminProductForm(form);
    setErrors(valErrs);
    if (Object.keys(valErrs).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        idProducto: form.idProducto.trim(),
        idServicio: form.idServicio.trim(),
        servicio: form.servicio.trim(),
        producto: form.producto.trim(),
        precio: Number(form.precio),
        idCatTipoServicio: form.idCatTipoServicio,
        tipoFront: form.tipoFront,
        tipoReferencia: form.tipoReferencia.trim() || undefined,
        hasDigitoVerificador: form.hasDigitoVerificador,
        showAyuda: form.showAyuda,
        legend: form.legend.trim() || undefined,
        status: form.status,
      };
      if (form.isEdit) {
        await adminApi.updateProduct(payload);
        toast.success('Producto actualizado');
      } else {
        await adminApi.createProduct(payload);
        toast.success('Producto creado en catálogo');
      }
      setFormModalOpen(false);
      await loadProducts();
    } catch (err) {
      toast.danger('Error al guardar producto', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkStatus = async (ids: string[], status: ProductStatus) => {
    if (ids.length === 0) return;
    setSubmitting(true);
    try {
      const res = await adminApi.changeProductsStatus(ids, status);
      toast.success(res.mensaje || 'Estado actualizado');
      await loadProducts();
    } catch (err) {
      toast.danger('Error al cambiar estado', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await adminApi.deleteProduct(deleteTarget.idProducto);
      setDeleteTarget(null);
      toast.success('Producto eliminado');
      await loadProducts();
    } catch (err) {
      toast.danger('Error al eliminar', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSync = async () => {
    setSubmitting(true);
    try {
      const res = await adminApi.syncProducts();
      setSyncConfirmOpen(false);
      toast.success('Sincronización completada', { description: res.mensaje });
      await loadProducts();
    } catch (err) {
      toast.danger('Error al sincronizar', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const allSelectedOnPage = products.length > 0 && products.every((p) => selectedIds.has(p.idProducto));
  const toggleSelectAll = () => {
    if (allSelectedOnPage) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(products.map((p) => p.idProducto)));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const resetFilters = () => {
    setBusqueda('');
    setEstadoFiltro('TODOS');
    setTipoOperacion('');
    setIdCatTipoServicio('');
    setProveedor('');
    setSoloMontoAbierto(false);
    setPrecioMin('');
    setPrecioMax('');
    setOrdenarPor('NOMBRE_ASC');
    setPage(0);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Administración de Productos</h1>
          <p className="text-sm text-[var(--muted)]">
            {totalElements} producto(s) coincidentes · Filtra, activa/desactiva en lote, duplica, edita o sincroniza con GestoPago.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onPress={() => setSyncConfirmOpen(true)}>
            <RefreshCw className="h-4 w-4" />
            Sincronizar GestoPago
          </Button>
          <Button
            variant="primary"
            onPress={() => {
              setForm(EMPTY_PRODUCT);
              setErrors({});
              setFormModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Nuevo producto
          </Button>
        </div>
      </div>

      <Card className="border border-[var(--border)] bg-[var(--surface)]">
        <Card.Content className="space-y-4 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <TextField variant="secondary">
              <Label>Buscar por nombre, servicio o ID</Label>
              <div className="relative w-full">
                <Input
                  value={busqueda}
                  placeholder="Telcel, Netflix, CFE..."
                  className="w-full pr-8"
                  onChange={(e) => {
                    setBusqueda(e.target.value);
                    setPage(0);
                  }}
                />
                <Search className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              </div>
            </TextField>

            <Select
              fullWidth
              variant="secondary"
              selectedKey={estadoFiltro}
              onSelectionChange={(k) => {
                setEstadoFiltro((String(k || 'TODOS') as 'TODOS' | 'ACTIVE' | 'INACTIVE'));
                setPage(0);
              }}
            >
              <Label>Estado</Label>
              <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="TODOS" textValue="Todos">Todos<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="ACTIVE" textValue="Activos">Activos (ACTIVE)<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="INACTIVE" textValue="Inactivos">Inactivos (INACTIVE)<ListBox.ItemIndicator /></ListBox.Item>
                </ListBox>
              </Select.Popover>
            </Select>

            <Select
              fullWidth
              variant="secondary"
              selectedKey={tipoOperacion || '__ALL__'}
              onSelectionChange={(k) => {
                const v = String(k || '__ALL__');
                setTipoOperacion(v === '__ALL__' ? '' : v);
                setPage(0);
              }}
            >
              <Label>Tipo de operación</Label>
              <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="__ALL__" textValue="Todos">Todos<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="RECARGA" textValue="Recargas">Recargas<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="GIFTCARD" textValue="Gift Cards / Pines">Gift Cards / Pines<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="PAGO_SERVICIO" textValue="Pago de servicios">Pago de servicios<ListBox.ItemIndicator /></ListBox.Item>
                </ListBox>
              </Select.Popover>
            </Select>

            <Select
              fullWidth
              variant="secondary"
              selectedKey={idCatTipoServicio || '__ALL__'}
              onSelectionChange={(k) => {
                const v = String(k || '__ALL__');
                setIdCatTipoServicio(v === '__ALL__' ? '' : v);
                setPage(0);
              }}
            >
              <Label>Categoría</Label>
              <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="__ALL__" textValue="Todas">Todas<ListBox.ItemIndicator /></ListBox.Item>
                  {CATEGORIAS_GESTOPAGO.map((cat) => (
                    <ListBox.Item key={cat.id} id={cat.id} textValue={cat.label}>
                      {cat.label}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>

            <Select
              fullWidth
              variant="secondary"
              selectedKey={proveedor || '__ALL__'}
              onSelectionChange={(k) => {
                const v = String(k || '__ALL__');
                setProveedor(v === '__ALL__' ? '' : v);
                setPage(0);
              }}
            >
              <Label>Proveedor / Marca</Label>
              <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="__ALL__" textValue="Todos">Todos<ListBox.ItemIndicator /></ListBox.Item>
                  {(filtersMeta?.proveedores || []).map((prov) => (
                    <ListBox.Item key={prov.nombre} id={prov.nombre} textValue={prov.nombre}>
                      {prov.nombre} ({prov.total})
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>

            <TextField variant="secondary">
              <Label>Precio mínimo</Label>
              <Input
                type="number"
                min={0}
                value={precioMin}
                placeholder="0"
                onChange={(e) => {
                  setPrecioMin(e.target.value);
                  setPage(0);
                }}
              />
            </TextField>

            <TextField variant="secondary">
              <Label>Precio máximo</Label>
              <Input
                type="number"
                min={0}
                value={precioMax}
                placeholder="5000"
                onChange={(e) => {
                  setPrecioMax(e.target.value);
                  setPage(0);
                }}
              />
            </TextField>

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
              <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="NOMBRE_ASC" textValue="Nombre A-Z">Nombre A-Z<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="PROVEEDOR_ASC" textValue="Proveedor A-Z">Proveedor A-Z<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="PRECIO_ASC" textValue="Menor precio">Menor precio<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="PRECIO_DESC" textValue="Mayor precio">Mayor precio<ListBox.ItemIndicator /></ListBox.Item>
                </ListBox>
              </Select.Popover>
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
            <Switch
              isSelected={soloMontoAbierto}
              onChange={(val) => {
                setSoloMontoAbierto(val);
                setPage(0);
              }}
            >
              <Switch.Content className="inline-flex cursor-pointer items-center gap-2">
                <Switch.Control><Switch.Thumb /></Switch.Control>
                <Label className="cursor-pointer text-xs">Solo productos de monto abierto</Label>
              </Switch.Content>
            </Switch>

            <Button type="button" size="sm" variant="ghost" onPress={resetFilters}>
              <X className="h-3.5 w-3.5" />
              Limpiar filtros
            </Button>
          </div>
        </Card.Content>
      </Card>

      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FFC93C]/50 bg-[#FFC93C]/10 px-4 py-3">
          <span className="inline-flex items-center gap-2 text-sm font-semibold">
            <CheckSquare className="h-4 w-4 text-[#b38600] dark:text-[#FFC93C]" />
            {selectedIds.size} producto(s) seleccionado(s)
          </span>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="primary"
              isDisabled={submitting}
              onPress={() => void handleBulkStatus(Array.from(selectedIds), 'ACTIVE')}
            >
              Activar seleccionados
            </Button>
            <Button
              size="sm"
              variant="danger"
              isDisabled={submitting}
              onPress={() => void handleBulkStatus(Array.from(selectedIds), 'INACTIVE')}
            >
              Desactivar seleccionados
            </Button>
          </div>
        </div>
      )}

      {errorMsg && (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{errorMsg}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      {loading ? (
        <LoadingScreen message="Cargando productos..." />
      ) : (
        <Card className="overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-secondary)] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="w-10 px-3 py-3">
                    <Checkbox isSelected={allSelectedOnPage} onChange={toggleSelectAll} aria-label="Seleccionar todos">
                      <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                    </Checkbox>
                  </th>
                  <th className="px-4 py-3">IDs</th>
                  <th className="px-4 py-3">Producto / Proveedor</th>
                  <th className="px-4 py-3">Categoría / Tipo</th>
                  <th className="px-4 py-3">Precio</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {products.map((p) => {
                  const isActive = p.status !== 'INACTIVE';
                  return (
                    <tr key={p.idProducto}>
                      <td className="px-3 py-3">
                        <Checkbox
                          isSelected={selectedIds.has(p.idProducto)}
                          onChange={() => toggleSelectOne(p.idProducto)}
                          aria-label={`Seleccionar ${p.producto}`}
                        >
                          <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                        </Checkbox>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        P:{p.idProducto} / S:{p.idServicio}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{p.producto}</p>
                        <p className="text-xs text-[var(--muted)]">{p.servicio}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p>{p.nombreCategoria}</p>
                        <p className="text-[var(--muted)]">{p.tipoOperacionSugerido}</p>
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {!p.precio || p.precio === 0 ? 'Abierto' : formatCurrency(p.precio)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            isDisabled={submitting}
                            aria-label={isActive ? 'Desactivar producto' : 'Activar producto'}
                            onPress={() => void handleBulkStatus([p.idProducto], isActive ? 'INACTIVE' : 'ACTIVE')}
                          >
                            <Power className={`h-3.5 w-3.5 ${isActive ? 'text-amber-500' : 'text-emerald-500'}`} />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            aria-label="Duplicar producto"
                            onPress={() => {
                              setForm({
                                isEdit: false,
                                idProducto: `${p.idProducto}_COPIA`,
                                idServicio: p.idServicio,
                                servicio: p.servicio,
                                producto: `${p.producto} (Copia)`,
                                precio: String(p.precio ?? 0),
                                idCatTipoServicio: p.idCatTipoServicio || '1',
                                tipoFront: p.tipoFront || '1',
                                tipoReferencia: p.tipoReferencia || '',
                                hasDigitoVerificador: Boolean(p.hasDigitoVerificador),
                                showAyuda: Boolean(p.showAyuda),
                                legend: p.legend || '',
                                status: p.status || 'ACTIVE',
                              });
                              setErrors({});
                              setFormModalOpen(true);
                            }}
                          >
                            <CopyPlus className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            aria-label="Editar producto"
                            onPress={() => {
                              setForm({
                                isEdit: true,
                                idProducto: p.idProducto,
                                idServicio: p.idServicio,
                                servicio: p.servicio,
                                producto: p.producto,
                                precio: String(p.precio ?? 0),
                                idCatTipoServicio: p.idCatTipoServicio || '1',
                                tipoFront: p.tipoFront || '1',
                                tipoReferencia: p.tipoReferencia || '',
                                hasDigitoVerificador: Boolean(p.hasDigitoVerificador),
                                showAyuda: Boolean(p.showAyuda),
                                legend: p.legend || '',
                                status: p.status || 'ACTIVE',
                              });
                              setErrors({});
                              setFormModalOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            aria-label="Eliminar producto"
                            onPress={() => setDeleteTarget(p)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[var(--border)] px-4 py-3">
              <span className="text-xs text-[var(--muted)]">
                Página {page + 1} de {totalPages}
              </span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" isDisabled={page === 0} onPress={() => setPage((p) => p - 1)}>
                  Anterior
                </Button>
                <Button size="sm" variant="outline" isDisabled={page + 1 >= totalPages} onPress={() => setPage((p) => p + 1)}>
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <Modal isOpen={formModalOpen} onOpenChange={setFormModalOpen}>
        <Modal.Backdrop>
          <Modal.Container size="lg" scroll="inside" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>{form.isEdit ? 'Editar producto' : 'Crear nuevo producto'}</Modal.Heading>
              </Modal.Header>
              <form onSubmit={handleSave}>
                <Modal.Body className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField isRequired isInvalid={Boolean(errors.idProducto)} variant="secondary" isDisabled={form.isEdit}>
                    <Label>ID Producto</Label>
                    <Input value={form.idProducto} onChange={(e) => setForm((p) => ({ ...p, idProducto: e.target.value }))} />
                    {errors.idProducto && <FieldError>{errors.idProducto}</FieldError>}
                  </TextField>

                  <TextField isRequired isInvalid={Boolean(errors.idServicio)} variant="secondary">
                    <Label>ID Servicio</Label>
                    <Input value={form.idServicio} onChange={(e) => setForm((p) => ({ ...p, idServicio: e.target.value }))} />
                    {errors.idServicio && <FieldError>{errors.idServicio}</FieldError>}
                  </TextField>

                  <TextField isRequired isInvalid={Boolean(errors.servicio)} variant="secondary">
                    <Label>Proveedor / Compañía</Label>
                    <Input value={form.servicio} onChange={(e) => setForm((p) => ({ ...p, servicio: e.target.value }))} />
                    {errors.servicio && <FieldError>{errors.servicio}</FieldError>}
                  </TextField>

                  <TextField isRequired isInvalid={Boolean(errors.producto)} variant="secondary">
                    <Label>Nombre del producto</Label>
                    <Input value={form.producto} onChange={(e) => setForm((p) => ({ ...p, producto: e.target.value }))} />
                    {errors.producto && <FieldError>{errors.producto}</FieldError>}
                  </TextField>

                  <TextField isRequired isInvalid={Boolean(errors.precio)} variant="secondary">
                    <Label>Precio (0 = monto abierto)</Label>
                    <Input type="number" min={0} step="0.01" value={form.precio} onChange={(e) => setForm((p) => ({ ...p, precio: e.target.value }))} />
                    {errors.precio && <FieldError>{errors.precio}</FieldError>}
                  </TextField>

                  <Select
                    isRequired
                    fullWidth
                    variant="secondary"
                    selectedKey={form.idCatTipoServicio}
                    onSelectionChange={(k) => setForm((p) => ({ ...p, idCatTipoServicio: String(k || '1') }))}
                  >
                    <Label>Categoría</Label>
                    <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        {CATEGORIAS_GESTOPAGO.map((cat) => (
                          <ListBox.Item key={cat.id} id={cat.id} textValue={cat.label}>
                            {cat.label}
                            <ListBox.ItemIndicator />
                          </ListBox.Item>
                        ))}
                      </ListBox>
                    </Select.Popover>
                  </Select>

                  <Select
                    fullWidth
                    variant="secondary"
                    selectedKey={form.tipoFront}
                    onSelectionChange={(k) => setForm((p) => ({ ...p, tipoFront: String(k || '1') }))}
                  >
                    <Label>Tipo interfaz (tipoFront)</Label>
                    <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        <ListBox.Item id="1" textValue="1 - Monto fijo / Recarga">1 - Monto fijo / Recarga<ListBox.ItemIndicator /></ListBox.Item>
                        <ListBox.Item id="2" textValue="2 - Pago servicio monto abierto">2 - Pago servicio monto abierto<ListBox.ItemIndicator /></ListBox.Item>
                      </ListBox>
                    </Select.Popover>
                  </Select>

                  <Select
                    fullWidth
                    variant="secondary"
                    selectedKey={form.status}
                    onSelectionChange={(k) => setForm((p) => ({ ...p, status: String(k || 'ACTIVE') as ProductStatus }))}
                  >
                    <Label>Estatus</Label>
                    <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        <ListBox.Item id="ACTIVE" textValue="ACTIVE">ACTIVE<ListBox.ItemIndicator /></ListBox.Item>
                        <ListBox.Item id="INACTIVE" textValue="INACTIVE">INACTIVE<ListBox.ItemIndicator /></ListBox.Item>
                      </ListBox>
                    </Select.Popover>
                  </Select>

                  <TextField variant="secondary">
                    <Label>Tipo de referencia (a, b, bc, c)</Label>
                    <Input value={form.tipoReferencia} onChange={(e) => setForm((p) => ({ ...p, tipoReferencia: e.target.value }))} />
                  </TextField>

                  <div className="flex flex-col justify-center gap-2">
                    <Switch isSelected={form.hasDigitoVerificador} onChange={(v) => setForm((p) => ({ ...p, hasDigitoVerificador: v }))}>
                      <Switch.Content className="inline-flex cursor-pointer items-center gap-2">
                        <Switch.Control><Switch.Thumb /></Switch.Control>
                        <Label className="cursor-pointer text-xs">Requiere dígito verificador</Label>
                      </Switch.Content>
                    </Switch>
                    <Switch isSelected={form.showAyuda} onChange={(v) => setForm((p) => ({ ...p, showAyuda: v }))}>
                      <Switch.Content className="inline-flex cursor-pointer items-center gap-2">
                        <Switch.Control><Switch.Thumb /></Switch.Control>
                        <Label className="cursor-pointer text-xs">Mostrar imagen de ayuda</Label>
                      </Switch.Content>
                    </Switch>
                  </div>

                  <TextField variant="secondary" className="sm:col-span-2">
                    <Label>Instrucciones / Leyenda (opcional)</Label>
                    <Input value={form.legend} onChange={(e) => setForm((p) => ({ ...p, legend: e.target.value }))} />
                  </TextField>
                </Modal.Body>
                <Modal.Footer>
                  <Button type="button" variant="outline" onPress={() => setFormModalOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" variant="primary" isDisabled={submitting}>
                    {submitting ? 'Guardando...' : 'Guardar producto'}
                  </Button>
                </Modal.Footer>
              </form>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Eliminar producto del catálogo"
        status="danger"
        isLoading={submitting}
        confirmLabel="Eliminar"
        description={`¿Seguro que deseas eliminar "${deleteTarget?.producto}" (${deleteTarget?.idProducto})?`}
        onConfirm={handleDelete}
      />

      <ConfirmDialog
        isOpen={syncConfirmOpen}
        onOpenChange={setSyncConfirmOpen}
        title="Sincronizar catálogo con GestoPago"
        status="warning"
        isLoading={submitting}
        confirmLabel="Sincronizar ahora"
        description="Se consultará el catálogo maestro de GestoPago y se actualizarán los productos disponibles."
        onConfirm={handleSync}
      />
    </div>
  );
}
