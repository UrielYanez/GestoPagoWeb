import {
  Alert,
  Button,
  Card,
  FieldError,
  Input,
  Label,
  ListBox,
  Modal,
  Select,
  TextField,
  toast,
} from '@heroui/react';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '@/core/http/apiClient';
import { CATEGORIAS_GESTOPAGO, validateAdminProductForm, type ValidationErrors } from '@/core/validation/validators';
import { adminApi } from '@/modules/admin/data/adminApi';
import { catalogApi } from '@/modules/catalog/data/catalogApi';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { StatusBadge } from '@/shared/components/StatusBadge';
import type { CatProductJsonDto, ProductStatus } from '@/shared/types/api';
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
  legend: '',
  status: 'ACTIVE',
};

export function AdminProductsPage() {
  const [products, setProducts] = useState<CatProductJsonDto[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_PRODUCT);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CatProductJsonDto | null>(null);
  const [syncConfirmOpen, setSyncConfirmOpen] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await catalogApi.searchProducts({
        busqueda: busqueda.trim() || undefined,
        incluirInactivos: true,
        page,
        size: 15,
      });
      setProducts(res.contenido || []);
      setTotalPages(res.totalPaginas || 0);
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [busqueda, page]);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">CRUD de Productos</h1>
          <p className="text-sm text-[var(--muted)]">
            Crea, edita, activa/desactiva, elimina o sincroniza productos del catálogo con GestoPago.
          </p>
        </div>
        <div className="flex gap-2">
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

      <TextField variant="secondary" className="max-w-md">
        <Label>Buscar producto o compañía</Label>
        <Input
          value={busqueda}
          placeholder="Buscar por nombre..."
          onChange={(e) => {
            setBusqueda(e.target.value);
            setPage(0);
          }}
        />
      </TextField>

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
        <Card className="border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-secondary)] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">IDs</th>
                  <th className="px-4 py-3">Producto / Proveedor</th>
                  <th className="px-4 py-3">Categoría</th>
                  <th className="px-4 py-3">Precio</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {products.map((p) => (
                  <tr key={p.idProducto}>
                    <td className="px-4 py-3 font-mono text-xs">
                      P:{p.idProducto} / S:{p.idServicio}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{p.producto}</p>
                      <p className="text-xs text-[var(--muted)]">{p.servicio}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">{p.nombreCategoria}</td>
                    <td className="px-4 py-3 font-medium">
                      {!p.precio || p.precio === 0 ? 'Abierto' : formatCurrency(p.precio)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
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
                          onPress={() => setDeleteTarget(p)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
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
          <Modal.Container size="lg" placement="center">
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
                    <Select.Trigger>
                      <Select.Value />
                      <Select.Indicator />
                    </Select.Trigger>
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
                    <Select.Trigger>
                      <Select.Value />
                      <Select.Indicator />
                    </Select.Trigger>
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
                    <Select.Trigger>
                      <Select.Value />
                      <Select.Indicator />
                    </Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        <ListBox.Item id="ACTIVE" textValue="ACTIVE">ACTIVE<ListBox.ItemIndicator /></ListBox.Item>
                        <ListBox.Item id="INACTIVE" textValue="INACTIVE">INACTIVE<ListBox.ItemIndicator /></ListBox.Item>
                      </ListBox>
                    </Select.Popover>
                  </Select>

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
