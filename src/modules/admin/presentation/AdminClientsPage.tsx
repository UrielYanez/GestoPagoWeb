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
import { Eye, Pencil, Plus, RotateCcw, ShieldOff, Users, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { extractApiError } from '@/core/http/apiClient';
import {
  INGRESO_MENSUAL_OPTIONS,
  OCUPACION_OPTIONS,
  formatIngresoMensualRange,
  resolveIngresoMensualRangeId,
  stripEmptyOptionals,
  validateProfileForm,
  type ProfileFormInput,
  type ValidationErrors,
} from '@/core/validation/validators';
import { adminApi } from '@/modules/admin/data/adminApi';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { CpAddressSelector } from '@/shared/components/CpAddressSelector';
import { EmptyState } from '@/shared/components/EmptyState';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { StatusBadge } from '@/shared/components/StatusBadge';
import type { ClienteResponseDto } from '@/shared/types/api';
import { formatCurrency, formatDateOnly, parseFormattedNumber } from '@/shared/utils/format';

export function AdminClientsPage() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClienteResponseDto[]>([]);

  const [nombreFiltro, setNombreFiltro] = useState('');
  const [apellidoFiltro, setApellidoFiltro] = useState('');
  const [correoFiltro, setCorreoFiltro] = useState('');
  const [curpFiltro, setCurpFiltro] = useState('');
  const [rfcFiltro, setRfcFiltro] = useState('');
  const [cuentaFiltro, setCuentaFiltro] = useState('');
  const [activoFiltro, setActivoFiltro] = useState<'TODOS' | 'TRUE' | 'FALSE'>('TODOS');

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [detailTarget, setDetailTarget] = useState<ClienteResponseDto | null>(null);
  const [editTarget, setEditTarget] = useState<ClienteResponseDto | null>(null);
  const [form, setForm] = useState<ProfileFormInput | null>(null);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const [deactivateTarget, setDeactivateTarget] = useState<ClienteResponseDto | null>(null);
  const [reactivateTarget, setReactivateTarget] = useState<ClienteResponseDto | null>(null);

  const loadClients = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await adminApi.searchClients({
        nombre: nombreFiltro.trim() || undefined,
        apellidoPaterno: apellidoFiltro.trim() || undefined,
        correo: correoFiltro.trim() || undefined,
        curp: curpFiltro.trim() || undefined,
        rfc: rfcFiltro.trim() || undefined,
        numeroCuenta: cuentaFiltro.trim() || undefined,
        activo: activoFiltro === 'TODOS' ? undefined : activoFiltro === 'TRUE',
        page,
        size: 12,
      });
      setClients(res.contenido || []);
      setTotalPages(res.totalPaginas || 0);
      setTotalElements(res.totalElementos || 0);
    } catch (err) {
      const info = extractApiError(err);
      if (info.status === 404) {
        setClients([]);
        setTotalPages(0);
        setTotalElements(0);
      } else {
        setErrorMsg(info.message);
        setClients([]);
      }
    } finally {
      setLoading(false);
    }
  }, [nombreFiltro, apellidoFiltro, correoFiltro, curpFiltro, rfcFiltro, cuentaFiltro, activoFiltro, page]);

  useEffect(() => {
    const t = setTimeout(() => void loadClients(), 200);
    return () => clearTimeout(t);
  }, [loadClients]);

  const openEdit = (c: ClienteResponseDto) => {
    setEditTarget(c);
    setErrors({});
    setForm({
      nombre: c.nombre || '',
      segundoNombre: c.segundoNombre || '',
      apellidoPaterno: c.apellidoPaterno || '',
      apellidoMaterno: c.apellidoMaterno || '',
      correoElectronico: c.correoElectronico || '',
      telefonoMovil: c.telefonoMovil || '',
      telefonoAlternativo: c.telefonoAlternativo || '',
      ocupacion: c.ocupacion || '',
      empresa: c.empresa || '',
      ingresoMensual: resolveIngresoMensualRangeId(c.ingresoMensual),
      calle: c.calle || '',
      numeroExterior: c.numeroExterior || '',
      numeroInterior: c.numeroInterior || '',
      codigoPostal: c.codigoPostal || '',
      colonia: c.colonia || '',
      municipio: c.municipio || '',
      estado: c.estado || '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !form) return;
    const errs = validateProfileForm(form);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      await adminApi.updateClient({
        id: editTarget.id,
        ...stripEmptyOptionals({ ...form, ingresoMensual: parseFormattedNumber(form.ingresoMensual) }),
        segundoNombre: form.segundoNombre?.trim() || '',
        telefonoAlternativo: form.telefonoAlternativo?.trim() || '',
        numeroInterior: form.numeroInterior?.trim() || '',
      });
      setEditTarget(null);
      toast.success('Cliente actualizado');
      await loadClients();
    } catch (err) {
      toast.danger('Error al actualizar cliente', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;
    setSubmitting(true);
    try {
      await adminApi.deactivateClient(deactivateTarget.id);
      setDeactivateTarget(null);
      toast.success('Cliente desactivado');
      await loadClients();
    } catch (err) {
      toast.danger('Error al desactivar', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReactivate = async () => {
    if (!reactivateTarget) return;
    setSubmitting(true);
    try {
      await adminApi.reactivateClient(reactivateTarget.id);
      setReactivateTarget(null);
      toast.success('Cliente reactivado', {
        description: 'Se reactivaron el expediente, el usuario y la cuenta principal.',
      });
      await loadClients();
    } catch (err) {
      toast.danger('Error al reactivar', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAccountForClient = async (clienteId: number) => {
    setSubmitting(true);
    try {
      const created = await adminApi.createAccountForClient(clienteId);
      toast.success('Nueva cuenta creada', { description: `Número: ${created.numeroCuenta}` });
      setDetailTarget(null);
      await loadClients();
    } catch (err) {
      toast.danger('No se pudo abrir cuenta', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const resetFilters = () => {
    setNombreFiltro('');
    setApellidoFiltro('');
    setCorreoFiltro('');
    setCurpFiltro('');
    setRfcFiltro('');
    setCuentaFiltro('');
    setActivoFiltro('TODOS');
    setPage(0);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Administración de Clientes</h1>
        <p className="text-sm text-[var(--muted)]">
          {totalElements} cliente(s) · Búsqueda multicriterio, ficha detallada con cuentas, edición, baja lógica y reactivación.
        </p>
      </div>

      <Card className="border border-[var(--border)] bg-[var(--surface)]">
        <Card.Content className="space-y-3 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <TextField variant="secondary">
              <Label>Nombre</Label>
              <Input
                value={nombreFiltro}
                placeholder="Buscar nombre..."
                onChange={(e) => {
                  setNombreFiltro(e.target.value);
                  setPage(0);
                }}
              />
            </TextField>
            <TextField variant="secondary">
              <Label>Apellido paterno</Label>
              <Input
                value={apellidoFiltro}
                placeholder="Buscar apellido..."
                onChange={(e) => {
                  setApellidoFiltro(e.target.value);
                  setPage(0);
                }}
              />
            </TextField>
            <TextField variant="secondary">
              <Label>Correo</Label>
              <Input
                value={correoFiltro}
                placeholder="Filtrar por correo..."
                onChange={(e) => {
                  setCorreoFiltro(e.target.value);
                  setPage(0);
                }}
              />
            </TextField>
            <TextField variant="secondary">
              <Label>Número de cuenta</Label>
              <Input
                value={cuentaFiltro}
                placeholder="10 dígitos..."
                onChange={(e) => {
                  setCuentaFiltro(e.target.value);
                  setPage(0);
                }}
              />
            </TextField>
            <TextField variant="secondary">
              <Label>CURP</Label>
              <Input
                value={curpFiltro}
                placeholder="Prefijo de CURP..."
                onChange={(e) => {
                  setCurpFiltro(e.target.value.toUpperCase());
                  setPage(0);
                }}
              />
            </TextField>
            <TextField variant="secondary">
              <Label>RFC</Label>
              <Input
                value={rfcFiltro}
                placeholder="Prefijo de RFC..."
                onChange={(e) => {
                  setRfcFiltro(e.target.value.toUpperCase());
                  setPage(0);
                }}
              />
            </TextField>
            <Select
              fullWidth
              variant="secondary"
              selectedKey={activoFiltro}
              onSelectionChange={(k) => {
                setActivoFiltro(String(k || 'TODOS') as 'TODOS' | 'TRUE' | 'FALSE');
                setPage(0);
              }}
            >
              <Label>Estado</Label>
              <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="TODOS" textValue="Todos">Todos<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="TRUE" textValue="Activos">Solo activos<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="FALSE" textValue="Inactivos">Solo inactivos<ListBox.ItemIndicator /></ListBox.Item>
                </ListBox>
              </Select.Popover>
            </Select>
            <div className="flex items-end">
              <Button type="button" variant="ghost" size="sm" onPress={resetFilters}>
                <X className="h-3.5 w-3.5" />
                Limpiar filtros
              </Button>
            </div>
          </div>
        </Card.Content>
      </Card>

      {errorMsg && (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{errorMsg}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      {loading ? (
        <LoadingScreen message="Consultando clientes..." />
      ) : clients.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Sin clientes coincidentes"
          description="No se encontraron clientes con los filtros ingresados."
        />
      ) : (
        <Card className="overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-secondary)] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Nombre completo</th>
                  <th className="px-4 py-3">Correo / Teléfono</th>
                  <th className="px-4 py-3">CURP / RFC</th>
                  <th className="px-4 py-3">Cuentas</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {clients.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-mono text-xs">{c.id}</td>
                    <td className="px-4 py-3 font-semibold">
                      {c.nombre} {c.segundoNombre || ''} {c.apellidoPaterno} {c.apellidoMaterno}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p>{c.correoElectronico}</p>
                      <p className="text-[var(--muted)]">{c.telefonoMovil}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      <p>{c.curp}</p>
                      <p className="text-[var(--muted)]">{c.rfc}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {c.cuentas?.length ?? 0} cuenta(s)
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.activo} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <Button size="sm" variant="outline" aria-label="Ver ficha" onPress={() => setDetailTarget(c)}>
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="sm" variant="outline" aria-label="Editar cliente" onPress={() => openEdit(c)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        {c.activo ? (
                          <Button
                            size="sm"
                            variant="danger"
                            aria-label="Desactivar cliente"
                            onPress={() => setDeactivateTarget(c)}
                          >
                            <ShieldOff className="h-3.5 w-3.5" />
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="primary"
                            aria-label="Reactivar cliente"
                            onPress={() => setReactivateTarget(c)}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </Button>
                        )}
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

      <Modal
        isOpen={detailTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDetailTarget(null);
        }}
      >
        <Modal.Backdrop>
          <Modal.Container size="lg" scroll="inside" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>
                  Ficha del cliente #{detailTarget?.id}: {detailTarget?.nombre} {detailTarget?.apellidoPaterno}
                </Modal.Heading>
              </Modal.Header>
              {detailTarget && (
                <Modal.Body className="space-y-4 text-sm">
                  <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-[var(--muted)]">Correo y teléfonos</p>
                      <p className="font-medium">{detailTarget.correoElectronico}</p>
                      <p className="text-xs">Móvil: {detailTarget.telefonoMovil} {detailTarget.telefonoAlternativo ? `· Alt: ${detailTarget.telefonoAlternativo}` : ''}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--muted)]">Identificación oficial</p>
                      <p className="font-mono text-xs">CURP: {detailTarget.curp}</p>
                      <p className="font-mono text-xs">RFC: {detailTarget.rfc} · Nac: {formatDateOnly(detailTarget.fechaNacimiento)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--muted)]">Laboral</p>
                      <p>{detailTarget.ocupacion} en {detailTarget.empresa}</p>
                      <p className="text-xs font-semibold">Ingreso: {formatIngresoMensualRange(detailTarget.ingresoMensual)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--muted)]">Domicilio</p>
                      <p className="text-xs">
                        {detailTarget.calle} #{detailTarget.numeroExterior}
                        {detailTarget.numeroInterior ? ` Int. ${detailTarget.numeroInterior}` : ''}, Col. {detailTarget.colonia}
                      </p>
                      <p className="text-xs">CP {detailTarget.codigoPostal}, {detailTarget.municipio}, {detailTarget.estado}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold">Cuentas bancarias vinculadas ({detailTarget.cuentas?.length ?? 0})</h3>
                      <Button
                        size="sm"
                        variant="outline"
                        isDisabled={submitting || !detailTarget.activo}
                        onPress={() => void handleCreateAccountForClient(detailTarget.id)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Abrir nueva cuenta
                      </Button>
                    </div>
                    {(detailTarget.cuentas || []).length === 0 ? (
                      <p className="text-xs text-[var(--muted)]">Este cliente aún no tiene cuentas registradas.</p>
                    ) : (
                      <div className="space-y-2">
                        {(detailTarget.cuentas || []).map((acc) => (
                          <div
                            key={acc.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] px-3 py-2"
                          >
                            <div>
                              <span className="font-mono font-semibold">{acc.numeroCuenta}</span>
                              <span className="ml-3 font-bold">{formatCurrency(acc.saldo)}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={acc.estatus} />
                              <Button
                                size="sm"
                                variant="ghost"
                                onPress={() => navigate(`/admin/cuentas?numeroCuenta=${acc.numeroCuenta}`)}
                              >
                                Administrar
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </Modal.Body>
              )}
              <Modal.Footer>
                {detailTarget && (
                  <Button
                    type="button"
                    variant="outline"
                    onPress={() => navigate(`/admin/transacciones?correo=${encodeURIComponent(detailTarget.correoElectronico)}`)}
                  >
                    Ver transacciones
                  </Button>
                )}
                <Button type="button" variant="primary" onPress={() => setDetailTarget(null)}>
                  Cerrar
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      <Modal
        isOpen={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
      >
        <Modal.Backdrop>
          <Modal.Container size="lg" scroll="inside" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>Editar cliente #{editTarget?.id}</Modal.Heading>
              </Modal.Header>
              {form && (
                <form onSubmit={handleSave}>
                  <Modal.Body className="space-y-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <TextField isRequired isInvalid={Boolean(errors.nombre)} variant="secondary">
                        <Label>Nombre</Label>
                        <Input value={form.nombre} onChange={(e) => setForm((p) => p && { ...p, nombre: e.target.value })} />
                        {errors.nombre && <FieldError>{errors.nombre}</FieldError>}
                      </TextField>
                      <TextField isInvalid={Boolean(errors.segundoNombre)} variant="secondary">
                        <Label>Segundo nombre</Label>
                        <Input value={form.segundoNombre || ''} onChange={(e) => setForm((p) => p && { ...p, segundoNombre: e.target.value })} />
                        {errors.segundoNombre && <FieldError>{errors.segundoNombre}</FieldError>}
                      </TextField>
                      <TextField isRequired isInvalid={Boolean(errors.apellidoPaterno)} variant="secondary">
                        <Label>Apellido paterno</Label>
                        <Input value={form.apellidoPaterno} onChange={(e) => setForm((p) => p && { ...p, apellidoPaterno: e.target.value })} />
                        {errors.apellidoPaterno && <FieldError>{errors.apellidoPaterno}</FieldError>}
                      </TextField>
                      <TextField isRequired isInvalid={Boolean(errors.apellidoMaterno)} variant="secondary">
                        <Label>Apellido materno</Label>
                        <Input value={form.apellidoMaterno} onChange={(e) => setForm((p) => p && { ...p, apellidoMaterno: e.target.value })} />
                        {errors.apellidoMaterno && <FieldError>{errors.apellidoMaterno}</FieldError>}
                      </TextField>
                      <TextField isRequired isInvalid={Boolean(errors.correoElectronico)} variant="secondary">
                        <Label>Correo</Label>
                        <Input value={form.correoElectronico} onChange={(e) => setForm((p) => p && { ...p, correoElectronico: e.target.value })} />
                        {errors.correoElectronico && <FieldError>{errors.correoElectronico}</FieldError>}
                      </TextField>
                      <TextField isRequired isInvalid={Boolean(errors.telefonoMovil)} variant="secondary">
                        <Label>Teléfono móvil</Label>
                        <Input maxLength={10} value={form.telefonoMovil} onChange={(e) => setForm((p) => p && { ...p, telefonoMovil: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
                        {errors.telefonoMovil && <FieldError>{errors.telefonoMovil}</FieldError>}
                      </TextField>
                      <TextField isInvalid={Boolean(errors.telefonoAlternativo)} variant="secondary">
                        <Label>Teléfono alternativo</Label>
                        <Input maxLength={10} value={form.telefonoAlternativo || ''} onChange={(e) => setForm((p) => p && { ...p, telefonoAlternativo: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
                        {errors.telefonoAlternativo && <FieldError>{errors.telefonoAlternativo}</FieldError>}
                      </TextField>
                      <Select
                        isRequired
                        fullWidth
                        placeholder="Selecciona ocupación"
                        variant="secondary"
                        isInvalid={Boolean(errors.ocupacion)}
                        selectedKey={form.ocupacion || null}
                        onSelectionChange={(k) => setForm((p) => p && { ...p, ocupacion: k ? String(k) : '' })}
                      >
                        <Label>Ocupación</Label>
                        <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                        <Select.Popover>
                          <ListBox>
                            {(form.ocupacion && !OCUPACION_OPTIONS.some((op) => op.id === form.ocupacion)
                              ? [{ id: form.ocupacion, label: form.ocupacion }, ...OCUPACION_OPTIONS]
                              : OCUPACION_OPTIONS
                            ).map((op) => (
                              <ListBox.Item key={op.id} id={op.id} textValue={op.label}>
                                {op.label}
                                <ListBox.ItemIndicator />
                              </ListBox.Item>
                            ))}
                          </ListBox>
                        </Select.Popover>
                        {errors.ocupacion && <FieldError>{errors.ocupacion}</FieldError>}
                      </Select>
                      <TextField isRequired isInvalid={Boolean(errors.empresa)} variant="secondary">
                        <Label>Empresa</Label>
                        <Input value={form.empresa} onChange={(e) => setForm((p) => p && { ...p, empresa: e.target.value })} />
                        {errors.empresa && <FieldError>{errors.empresa}</FieldError>}
                      </TextField>
                      <Select
                        isRequired
                        fullWidth
                        placeholder="Selecciona rango"
                        variant="secondary"
                        isInvalid={Boolean(errors.ingresoMensual)}
                        selectedKey={form.ingresoMensual || null}
                        onSelectionChange={(k) => setForm((p) => p && { ...p, ingresoMensual: k ? String(k) : '' })}
                      >
                        <Label>Ingreso mensual (MXN)</Label>
                        <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                        <Select.Popover>
                          <ListBox>
                            {INGRESO_MENSUAL_OPTIONS.map((op) => (
                              <ListBox.Item key={op.id} id={op.id} textValue={op.label}>
                                {op.label}
                                <ListBox.ItemIndicator />
                              </ListBox.Item>
                            ))}
                          </ListBox>
                        </Select.Popover>
                        {errors.ingresoMensual && <FieldError>{errors.ingresoMensual}</FieldError>}
                      </Select>
                      <TextField isRequired isInvalid={Boolean(errors.calle)} variant="secondary">
                        <Label>Calle</Label>
                        <Input value={form.calle} onChange={(e) => setForm((p) => p && { ...p, calle: e.target.value })} />
                        {errors.calle && <FieldError>{errors.calle}</FieldError>}
                      </TextField>
                      <TextField isRequired isInvalid={Boolean(errors.numeroExterior)} variant="secondary">
                        <Label>Número exterior</Label>
                        <Input value={form.numeroExterior} onChange={(e) => setForm((p) => p && { ...p, numeroExterior: e.target.value })} />
                        {errors.numeroExterior && <FieldError>{errors.numeroExterior}</FieldError>}
                      </TextField>
                      <TextField variant="secondary">
                        <Label>Número interior</Label>
                        <Input value={form.numeroInterior || ''} onChange={(e) => setForm((p) => p && { ...p, numeroInterior: e.target.value })} />
                      </TextField>
                    </div>
                    <CpAddressSelector
                      codigoPostal={form.codigoPostal}
                      colonia={form.colonia}
                      municipio={form.municipio}
                      estado={form.estado}
                      errors={errors}
                      onChange={(patch) => setForm((p) => (p ? { ...p, ...patch } : p))}
                    />
                  </Modal.Body>
                  <Modal.Footer>
                    <Button type="button" variant="outline" onPress={() => setEditTarget(null)}>
                      Cancelar
                    </Button>
                    <Button type="submit" variant="primary" isDisabled={submitting}>
                      Guardar cambios
                    </Button>
                  </Modal.Footer>
                </form>
              )}
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      <ConfirmDialog
        isOpen={deactivateTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeactivateTarget(null);
        }}
        title="Desactivar cliente"
        status="danger"
        isLoading={submitting}
        confirmLabel="Desactivar"
        description={`Se desactivará al cliente ${deactivateTarget?.nombre} ${deactivateTarget?.apellidoPaterno}, su usuario y todas sus cuentas.`}
        onConfirm={handleDeactivate}
      />

      <ConfirmDialog
        isOpen={reactivateTarget !== null}
        onOpenChange={(open) => {
          if (!open) setReactivateTarget(null);
        }}
        title="Reactivar cliente"
        status="warning"
        isLoading={submitting}
        confirmLabel="Reactivar ahora"
        description={`Se reactivará el expediente de ${reactivateTarget?.nombre} ${reactivateTarget?.apellidoPaterno}, su acceso y su cuenta principal.`}
        onConfirm={handleReactivate}
      />
    </div>
  );
}
