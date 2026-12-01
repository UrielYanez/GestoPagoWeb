import {
  Alert,
  Button,
  Card,
  FieldError,
  Input,
  Label,
  ListBox,
  Select,
  TextField,
  toast,
} from '@heroui/react';
import { BadgeCheck, Save, ShieldAlert, ShieldCheck, UserCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';
import { extractApiError } from '@/core/http/apiClient';
import {
  INGRESO_MENSUAL_OPTIONS,
  OCUPACION_OPTIONS,
  resolveIngresoMensualRangeId,
  stripEmptyOptionals,
  validateProfileField,
  validateProfileForm,
  type ProfileFormInput,
  type ValidationErrors,
} from '@/core/validation/validators';
import { profileApi } from '@/modules/profile/data/profileApi';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { CpAddressSelector } from '@/shared/components/CpAddressSelector';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { TwoFactorSetupCard } from '@/shared/components/TwoFactorSetupCard';
import type { ClienteResponseDto } from '@/shared/types/api';
import { parseFormattedNumber } from '@/shared/utils/format';

export function ProfilePage() {
  const { session, refreshSession, clearLocalSession } = useAuth();
  const navigate = useNavigate();

  const [cliente, setCliente] = useState<ClienteResponseDto | null>(null);
  const [form, setForm] = useState<ProfileFormInput | null>(null);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  useEffect(() => {
    profileApi
      .getMyProfile()
      .then((c) => {
        setCliente(c);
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
      })
      .catch((err) => setErrorMsg(extractApiError(err).message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingScreen message="Cargando tu perfil..." />;
  if (!cliente || !form) {
    if (session?.rol === 'ADMIN') {
      return (
        <div className="mx-auto max-w-2xl space-y-6">
          <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-sm">
            <Card.Header className="flex flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFC93C]/20 text-[#2B2D31] dark:text-[#FFC93C]">
                  <UserCircle className="h-6 w-6" />
                </div>
                <div>
                  <Card.Title className="text-lg">Perfil de Administrador</Card.Title>
                  <p className="text-xs text-[var(--muted)]">{session.correo}</p>
                </div>
              </div>
              <span
                aria-readonly="true"
                className="inline-flex select-none items-center gap-1.5 rounded-full border border-[#FFC93C]/40 bg-[#FFC93C]/15 px-3 py-1 text-xs font-semibold text-[#8A6400] dark:text-[#FFC93C]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Cuenta administrativa
              </span>
            </Card.Header>
            <Card.Content className="space-y-4">
              <p className="text-sm text-[var(--muted)]">
                Esta cuenta tiene privilegios administrativos globales y no requiere un expediente bancario de cliente
                para administrar usuarios, cuentas, catálogo ni transacciones.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button variant="primary" onPress={() => navigate('/admin')}>
                  Ir al Panel Administrativo
                </Button>
                <Button variant="secondary" onPress={() => navigate('/admin/clientes')}>
                  Gestionar Clientes
                </Button>
              </div>
            </Card.Content>
          </Card>

          <TwoFactorSetupCard />
        </div>
      );
    }
    return (
      <Alert status="danger">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Description>{errorMsg || 'No se pudo cargar tu perfil.'}</Alert.Description>
        </Alert.Content>
      </Alert>
    );
  }

  const updateField = (field: keyof ProfileFormInput, value: string) => {
    if (!form) return;
    const nextForm: ProfileFormInput = { ...form, [field]: value };
    setForm(nextForm);
    setErrors((prev) => {
      const next = { ...prev };
      const msg = validateProfileField(field, nextForm);
      if (msg) next[field] = msg;
      else delete next[field];
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateProfileForm(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSaving(true);
    setErrorMsg(null);
    try {
      const correoAnterior = cliente.correoElectronico;
      const payload = {
        id: cliente.id,
        ...stripEmptyOptionals({
          ...form,
          ingresoMensual: parseFormattedNumber(form.ingresoMensual),
        }),
        segundoNombre: form.segundoNombre?.trim() || '',
        telefonoAlternativo: form.telefonoAlternativo?.trim() || '',
        numeroInterior: form.numeroInterior?.trim() || '',
      };
      const updated = await profileApi.updateProfile(payload);
      setCliente(updated);

      if (correoAnterior.toLowerCase() !== updated.correoElectronico.toLowerCase()) {
        toast.info('Correo actualizado', {
          description: 'Por seguridad debes iniciar sesión con tu nuevo correo electrónico.',
        });
        clearLocalSession();
        navigate('/login', { replace: true });
        return;
      }

      await refreshSession();
      toast.success('Perfil actualizado correctamente');
    } catch (err) {
      const info = extractApiError(err);
      setErrorMsg(info.message);
      if (info.fieldErrors) setErrors((p) => ({ ...p, ...info.fieldErrors }));
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    setSaving(true);
    try {
      await profileApi.deactivateProfile(cliente.id);
      toast.warning('Perfil desactivado', {
        description: 'Tu perfil y cuentas fueron dados de baja lógica. Puedes reactivarlos en cualquier momento.',
      });
      clearLocalSession();
      navigate('/login', { replace: true });
    } catch (err) {
      toast.danger('Error al desactivar', { description: extractApiError(err).message });
    } finally {
      setSaving(false);
    }
  };

  const ocupacionOptionsForForm =
    form.ocupacion && !OCUPACION_OPTIONS.some((op) => op.id === form.ocupacion)
      ? [{ id: form.ocupacion, label: form.ocupacion }, ...OCUPACION_OPTIONS]
      : OCUPACION_OPTIONS;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Mi perfil completo</h1>
          <p className="text-sm text-[var(--muted)]">
            Actualiza tus datos personales, laborales y de domicilio.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            aria-readonly="true"
            className="inline-flex select-none items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-secondary)] px-3 py-1 text-xs font-semibold text-[var(--foreground)]"
          >
            <BadgeCheck className="h-3.5 w-3.5 text-[#FFC93C]" />
            {session?.rol === 'ADMIN' ? 'Cuenta administrativa' : 'Cuenta personal'}
          </span>
          <StatusBadge status={cliente.activo} />
        </div>
      </div>

      {errorMsg && (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{errorMsg}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      <Card className="border border-[var(--border)] bg-[var(--surface)]">
        <Card.Header>
          <Card.Title className="flex items-center gap-2 text-base">
            <UserCircle className="h-5 w-5 text-[#FFC93C]" />
            Datos de identificación oficial
          </Card.Title>
        </Card.Header>
        <Card.Content className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div className="rounded-xl bg-[var(--surface-secondary)] p-3">
            <span className="text-xs text-[var(--muted)]">CURP</span>
            <p className="font-mono font-semibold">{cliente.curp}</p>
          </div>
          <div className="rounded-xl bg-[var(--surface-secondary)] p-3">
            <span className="text-xs text-[var(--muted)]">RFC</span>
            <p className="font-mono font-semibold">{cliente.rfc}</p>
          </div>
          <div className="rounded-xl bg-[var(--surface-secondary)] p-3">
            <span className="text-xs text-[var(--muted)]">Fecha de nacimiento</span>
            <p className="font-semibold">{cliente.fechaNacimiento}</p>
          </div>
        </Card.Content>
      </Card>

      <Card className="border border-[var(--border)] bg-[var(--surface)]">
        <Card.Content className="p-5 sm:p-6">
          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField isRequired isInvalid={Boolean(errors.nombre)} variant="secondary">
                <Label>Nombre</Label>
                <Input value={form.nombre} onChange={(e) => updateField('nombre', e.target.value)} />
                {errors.nombre && <FieldError>{errors.nombre}</FieldError>}
              </TextField>

              <TextField isInvalid={Boolean(errors.segundoNombre)} variant="secondary">
                <Label>Segundo nombre</Label>
                <Input
                  value={form.segundoNombre || ''}
                  onChange={(e) => updateField('segundoNombre', e.target.value)}
                />
                {errors.segundoNombre && <FieldError>{errors.segundoNombre}</FieldError>}
              </TextField>

              <TextField isRequired isInvalid={Boolean(errors.apellidoPaterno)} variant="secondary">
                <Label>Apellido paterno</Label>
                <Input
                  value={form.apellidoPaterno}
                  onChange={(e) => updateField('apellidoPaterno', e.target.value)}
                />
                {errors.apellidoPaterno && <FieldError>{errors.apellidoPaterno}</FieldError>}
              </TextField>

              <TextField isRequired isInvalid={Boolean(errors.apellidoMaterno)} variant="secondary">
                <Label>Apellido materno</Label>
                <Input
                  value={form.apellidoMaterno}
                  onChange={(e) => updateField('apellidoMaterno', e.target.value)}
                />
                {errors.apellidoMaterno && <FieldError>{errors.apellidoMaterno}</FieldError>}
              </TextField>

              <TextField isRequired isInvalid={Boolean(errors.correoElectronico)} variant="secondary">
                <Label>Correo electrónico</Label>
                <Input
                  type="email"
                  value={form.correoElectronico}
                  onChange={(e) => updateField('correoElectronico', e.target.value)}
                />
                {errors.correoElectronico && <FieldError>{errors.correoElectronico}</FieldError>}
              </TextField>

              <TextField isRequired isInvalid={Boolean(errors.telefonoMovil)} variant="secondary">
                <Label>Teléfono móvil (10 dígitos)</Label>
                <Input
                  maxLength={10}
                  value={form.telefonoMovil}
                  onChange={(e) => updateField('telefonoMovil', e.target.value.replace(/\D/g, '').slice(0, 10))}
                />
                {errors.telefonoMovil && <FieldError>{errors.telefonoMovil}</FieldError>}
              </TextField>

              <TextField isInvalid={Boolean(errors.telefonoAlternativo)} variant="secondary">
                <Label>Teléfono alternativo</Label>
                <Input
                  maxLength={10}
                  value={form.telefonoAlternativo || ''}
                  onChange={(e) =>
                    updateField('telefonoAlternativo', e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                />
                {errors.telefonoAlternativo && <FieldError>{errors.telefonoAlternativo}</FieldError>}
              </TextField>

              <Select
                isRequired
                fullWidth
                placeholder="Selecciona tu ocupación"
                variant="secondary"
                isInvalid={Boolean(errors.ocupacion)}
                selectedKey={form.ocupacion || null}
                onSelectionChange={(k) => updateField('ocupacion', k ? String(k) : '')}
              >
                <Label>Ocupación</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {ocupacionOptionsForForm.map((op) => (
                      <ListBox.Item key={op.id} id={op.id} textValue={op.label}>
                        {op.label}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
                {errors.ocupacion && <FieldError className="text-xs leading-tight">{errors.ocupacion}</FieldError>}
              </Select>

              <TextField isRequired isInvalid={Boolean(errors.empresa)} variant="secondary">
                <Label>Empresa</Label>
                <Input value={form.empresa} onChange={(e) => updateField('empresa', e.target.value)} />
                {errors.empresa && <FieldError className="text-xs leading-tight">{errors.empresa}</FieldError>}
              </TextField>

              <Select
                isRequired
                fullWidth
                placeholder="Selecciona un rango de ingreso"
                variant="secondary"
                isInvalid={Boolean(errors.ingresoMensual)}
                selectedKey={form.ingresoMensual || null}
                onSelectionChange={(k) => updateField('ingresoMensual', k ? String(k) : '')}
              >
                <Label>Ingreso mensual (MXN)</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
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
                {errors.ingresoMensual && <FieldError className="text-xs leading-tight">{errors.ingresoMensual}</FieldError>}
              </Select>
            </div>

            <div className="space-y-4 border-t border-[var(--border)] pt-4">
              <h2 className="text-base font-semibold">Domicilio</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <TextField isRequired isInvalid={Boolean(errors.calle)} variant="secondary">
                    <Label>Calle</Label>
                    <Input value={form.calle} onChange={(e) => updateField('calle', e.target.value)} />
                    {errors.calle && <FieldError>{errors.calle}</FieldError>}
                  </TextField>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <TextField isRequired isInvalid={Boolean(errors.numeroExterior)} variant="secondary">
                    <Label>No. Ext.</Label>
                    <Input
                      value={form.numeroExterior}
                      onChange={(e) => updateField('numeroExterior', e.target.value)}
                    />
                    {errors.numeroExterior && <FieldError>{errors.numeroExterior}</FieldError>}
                  </TextField>
                  <TextField variant="secondary">
                    <Label>No. Int.</Label>
                    <Input
                      value={form.numeroInterior || ''}
                      onChange={(e) => updateField('numeroInterior', e.target.value)}
                    />
                  </TextField>
                </div>
              </div>

              <CpAddressSelector
                codigoPostal={form.codigoPostal}
                colonia={form.colonia}
                municipio={form.municipio}
                estado={form.estado}
                errors={{
                  codigoPostal: errors.codigoPostal,
                  colonia: errors.colonia,
                  municipio: errors.municipio,
                  estado: errors.estado,
                }}
                onChange={(patch) => {
                  setForm((prev) => (prev ? { ...prev, ...patch } : prev));
                  setErrors((prev) => {
                    const next = { ...prev };
                    for (const k of Object.keys(patch)) delete next[k];
                    return next;
                  });
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
              <Button
                type="button"
                variant="danger"
                onPress={() => setDeactivateOpen(true)}
              >
                <ShieldAlert className="h-4 w-4" />
                Desactivar mi perfil
              </Button>
              <Button type="submit" variant="primary" isDisabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? 'Guardando cambios...' : 'Guardar cambios'}
              </Button>
            </div>
          </form>
        </Card.Content>
      </Card>

      <TwoFactorSetupCard />

      <ConfirmDialog
        isOpen={deactivateOpen}
        onOpenChange={setDeactivateOpen}
        title="¿Desactivar perfil y cuentas?"
        status="danger"
        isLoading={saving}
        confirmLabel="Sí, desactivar cuenta"
        description="Se realizará una baja lógica de tu usuario, perfil y cuentas bancarias. Posteriormente podrás reactivarlos desde la pantalla de reactivación con tu CURP y RFC."
        onConfirm={handleDeactivate}
      />
    </div>
  );
}
