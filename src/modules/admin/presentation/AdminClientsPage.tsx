import {
  Alert,
  Button,
  Card,
  FieldError,
  Input,
  Label,
  Modal,
  TextField,
  toast,
} from '@heroui/react';
import { Pencil, ShieldOff, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '@/core/http/apiClient';
import { stripEmptyOptionals, validateProfileForm, type ProfileFormInput, type ValidationErrors } from '@/core/validation/validators';
import { adminApi } from '@/modules/admin/data/adminApi';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { CpAddressSelector } from '@/shared/components/CpAddressSelector';
import { EmptyState } from '@/shared/components/EmptyState';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { StatusBadge } from '@/shared/components/StatusBadge';
import type { ClienteResponseDto } from '@/shared/types/api';
import { formatThousandsInput, parseFormattedNumber } from '@/shared/utils/format';

export function AdminClientsPage() {
  const [clients, setClients] = useState<ClienteResponseDto[]>([]);
  const [correoFiltro, setCorreoFiltro] = useState('');
  const [curpFiltro, setCurpFiltro] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [editTarget, setEditTarget] = useState<ClienteResponseDto | null>(null);
  const [form, setForm] = useState<ProfileFormInput | null>(null);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const [deactivateTarget, setDeactivateTarget] = useState<ClienteResponseDto | null>(null);

  const loadClients = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await adminApi.searchClients({
        correo: correoFiltro.trim() || undefined,
        curp: curpFiltro.trim() || undefined,
        page,
        size: 12,
      });
      setClients(res.contenido || []);
      setTotalPages(res.totalPaginas || 0);
    } catch (err) {
      const info = extractApiError(err);
      if (info.status === 404) {
        setClients([]);
        setTotalPages(0);
      } else {
        setErrorMsg(info.message);
        setClients([]);
      }
    } finally {
      setLoading(false);
    }
  }, [correoFiltro, curpFiltro, page]);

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
      ingresoMensual: c.ingresoMensual ? formatThousandsInput(String(c.ingresoMensual)) : '',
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Administración de Clientes</h1>
        <p className="text-sm text-[var(--muted)]">
          Búsqueda multicriterio, edición completa y baja lógica administrativa.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-w-2xl">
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
      </div>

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
        <Card className="border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-secondary)] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Nombre completo</th>
                  <th className="px-4 py-3">Correo / Teléfono</th>
                  <th className="px-4 py-3">CURP / RFC</th>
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
                    <td className="px-4 py-3">
                      <StatusBadge status={c.activo} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <Button size="sm" variant="outline" isDisabled={!c.activo} onPress={() => openEdit(c)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          isDisabled={!c.activo}
                          onPress={() => setDeactivateTarget(c)}
                        >
                          <ShieldOff className="h-3.5 w-3.5" />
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
                      <TextField isRequired isInvalid={Boolean(errors.ocupacion)} variant="secondary">
                        <Label>Ocupación</Label>
                        <Input value={form.ocupacion} onChange={(e) => setForm((p) => p && { ...p, ocupacion: e.target.value })} />
                        {errors.ocupacion && <FieldError>{errors.ocupacion}</FieldError>}
                      </TextField>
                      <TextField isRequired isInvalid={Boolean(errors.empresa)} variant="secondary">
                        <Label>Empresa</Label>
                        <Input value={form.empresa} onChange={(e) => setForm((p) => p && { ...p, empresa: e.target.value })} />
                        {errors.empresa && <FieldError>{errors.empresa}</FieldError>}
                      </TextField>
                      <TextField isRequired isInvalid={Boolean(errors.ingresoMensual)} variant="secondary">
                        <Label>Ingreso mensual (MXN)</Label>
                        <Input type="text" inputMode="decimal" placeholder="Ej. 15,000.00" value={form.ingresoMensual} onChange={(e) => setForm((p) => p && { ...p, ingresoMensual: formatThousandsInput(e.target.value) })} />
                        {errors.ingresoMensual && <FieldError>{errors.ingresoMensual}</FieldError>}
                      </TextField>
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
    </div>
  );
}
