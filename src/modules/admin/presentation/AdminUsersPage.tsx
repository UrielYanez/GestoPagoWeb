import {
  Alert,
  Button,
  Card,
  Chip,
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
import {
  Activity,
  LogOut,
  QrCode,
  ShieldCheck,
  ShieldPlus,
  Unlock,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/core/auth/AuthContext';
import { extractApiError } from '@/core/http/apiClient';
import {
  ESTADO_CIVIL_OPTIONS,
  NACIONALIDAD_OPTIONS,
  PAIS_OPTIONS,
  ROL_OPTIONS,
  SEXO_OPTIONS,
  stripEmptyOptionals,
  validateAdminUserForm,
  validateEmail,
  validatePassword,
  validateRegisterForm,
  type RegisterFormInput,
  type ValidationErrors,
} from '@/core/validation/validators';
import { adminApi } from '@/modules/admin/data/adminApi';
import { authApi } from '@/modules/auth/data/authApi';
import { CpAddressSelector } from '@/shared/components/CpAddressSelector';
import { EmptyState } from '@/shared/components/EmptyState';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { StatusBadge } from '@/shared/components/StatusBadge';
import type { RolUsuario, UsuarioResponseDto } from '@/shared/types/api';
import { formatDateTime, formatThousandsInput, parseFormattedNumber } from '@/shared/utils/format';

const INITIAL_CLIENT_FORM: RegisterFormInput = {
  nombre: '',
  segundoNombre: '',
  apellidoPaterno: '',
  apellidoMaterno: '',
  fechaNacimiento: '',
  curp: '',
  rfc: '',
  sexo: 'MASCULINO',
  nacionalidad: 'MEXICANA',
  estadoCivil: 'SOLTERO',
  correoElectronico: '',
  password: '',
  confirmPassword: '',
  telefonoMovil: '',
  telefonoAlternativo: '',
  calle: '',
  numeroExterior: '',
  numeroInterior: '',
  codigoPostal: '',
  colonia: '',
  municipio: '',
  estado: '',
  pais: 'MEXICO',
  ocupacion: '',
  empresa: '',
  ingresoMensual: '',
};

export function AdminUsersPage() {
  const { session } = useAuth();
  const [users, setUsers] = useState<UsuarioResponseDto[]>([]);

  const [correoFiltro, setCorreoFiltro] = useState('');
  const [clienteIdFiltro, setClienteIdFiltro] = useState('');
  const [rolFiltro, setRolFiltro] = useState<'TODOS' | RolUsuario>('TODOS');
  const [activoFiltro, setActivoFiltro] = useState<'TODOS' | 'TRUE' | 'FALSE'>('TODOS');
  const [bloqueadoFiltro, setBloqueadoFiltro] = useState<'TODOS' | 'TRUE' | 'FALSE'>('TODOS');
  const [totpFiltro, setTotpFiltro] = useState<'TODOS' | 'TRUE' | 'FALSE'>('TODOS');
  const [sesionFiltro, setSesionFiltro] = useState<'TODOS' | 'TRUE' | 'FALSE'>('TODOS');

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newCorreo, setNewCorreo] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRol, setNewRol] = useState<RolUsuario>('ADMIN');
  const [createErrors, setCreateErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const [editUser, setEditUser] = useState<UsuarioResponseDto | null>(null);
  const [editCorreo, setEditCorreo] = useState('');
  const [editCorreoError, setEditCorreoError] = useState<string | null>(null);
  const [editRol, setEditRol] = useState<RolUsuario>('CLIENTE');
  const [editActivo, setEditActivo] = useState(true);
  const [editDesbloquear, setEditDesbloquear] = useState(true);
  const [editForzarCierre, setEditForzarCierre] = useState(false);
  const [editResetear2fa, setEditResetear2fa] = useState(false);
  const [editNuevaPassword, setEditNuevaPassword] = useState('');
  const [editPassError, setEditPassError] = useState<string | null>(null);

  const [createClientOpen, setCreateClientOpen] = useState(false);
  const [clientForm, setClientForm] = useState<RegisterFormInput>(INITIAL_CLIENT_FORM);
  const [clientErrors, setClientErrors] = useState<ValidationErrors>({});

  const parseTri = (v: 'TODOS' | 'TRUE' | 'FALSE'): boolean | undefined =>
    v === 'TODOS' ? undefined : v === 'TRUE';

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const parsedCli = clienteIdFiltro.trim() ? Number(clienteIdFiltro.trim()) : undefined;
      const res = await adminApi.searchUsers({
        correo: correoFiltro.trim() || undefined,
        clienteId: parsedCli && Number.isFinite(parsedCli) ? parsedCli : undefined,
        rol: rolFiltro === 'TODOS' ? undefined : rolFiltro,
        activo: parseTri(activoFiltro),
        bloqueado: parseTri(bloqueadoFiltro),
        totpHabilitado: parseTri(totpFiltro),
        sesionActiva: parseTri(sesionFiltro),
        page,
        size: 15,
      });
      setUsers(res.contenido || []);
      setTotalPages(res.totalPaginas || 0);
      setTotalElements(res.totalElementos || 0);
    } catch (err) {
      const info = extractApiError(err);
      if (info.status === 404) {
        setUsers([]);
        setTotalPages(0);
        setTotalElements(0);
      } else {
        setErrorMsg(info.message);
        setUsers([]);
      }
    } finally {
      setLoading(false);
    }
  }, [correoFiltro, clienteIdFiltro, rolFiltro, activoFiltro, bloqueadoFiltro, totpFiltro, sesionFiltro, page]);

  useEffect(() => {
    const t = setTimeout(() => void loadUsers(), 200);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const handleQuickAction = async (
    u: UsuarioResponseDto,
    patch: { desbloquear?: boolean; forzarCierreSesion?: boolean; resetear2fa?: boolean },
    okTitle: string,
  ) => {
    setSubmitting(true);
    try {
      await adminApi.updateUser({ id: u.id, ...patch });
      toast.success(okTitle, { description: u.correo });
      await loadUsers();
    } catch (err) {
      toast.danger('No se pudo completar la acción', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateAdminUserForm({ correo: newCorreo, password: newPassword });
    setCreateErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      await adminApi.createAdminUser({
        correo: newCorreo.trim(),
        password: newPassword,
        rol: newRol,
      });
      setCreateOpen(false);
      setNewCorreo('');
      setNewPassword('');
      toast.success(`Usuario ${newRol} creado`);
      await loadUsers();
    } catch (err) {
      toast.danger('Error al crear usuario', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    const mailErr = validateEmail(editCorreo);
    if (mailErr) {
      setEditCorreoError(mailErr);
      return;
    }
    if (editNuevaPassword.trim()) {
      const passErr = validatePassword(editNuevaPassword);
      if (passErr) {
        setEditPassError(passErr);
        return;
      }
    }
    setSubmitting(true);
    try {
      await adminApi.updateUser({
        id: editUser.id,
        correo: editCorreo.trim() !== editUser.correo ? editCorreo.trim() : undefined,
        rol: editRol,
        activo: editActivo,
        desbloquear: editDesbloquear,
        forzarCierreSesion: editForzarCierre,
        resetear2fa: editResetear2fa,
        nuevaPassword: editNuevaPassword.trim() || undefined,
      });
      setEditUser(null);
      toast.success('Usuario actualizado');
      await loadUsers();
    } catch (err) {
      toast.danger('Error al actualizar usuario', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateRegisterForm(clientForm);
    setClientErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const { confirmPassword: _, ...rest } = clientForm;
      const payload = stripEmptyOptionals({
        ...rest,
        curp: rest.curp.trim().toUpperCase(),
        rfc: rest.rfc.trim().toUpperCase(),
        ingresoMensual: parseFormattedNumber(rest.ingresoMensual),
      });
      await authApi.registerClient(payload);
      setCreateClientOpen(false);
      setClientForm(INITIAL_CLIENT_FORM);
      setClientErrors({});
      toast.success('Perfil CLIENTE creado', {
        description: 'Cliente, usuario y cuenta bancaria inicial registrados correctamente.',
      });
      await loadUsers();
    } catch (err) {
      toast.danger('Error al registrar cliente', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const resetFilters = () => {
    setCorreoFiltro('');
    setClienteIdFiltro('');
    setRolFiltro('TODOS');
    setActivoFiltro('TODOS');
    setBloqueadoFiltro('TODOS');
    setTotpFiltro('TODOS');
    setSesionFiltro('TODOS');
    setPage(0);
  };

  const isSelfEdit = Boolean(
    editUser && session?.correo && editUser.correo.toLowerCase() === session.correo.toLowerCase(),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Gestión de Usuarios, Roles y Seguridad</h1>
          <p className="text-sm text-[var(--muted)]">
            {totalElements} usuario(s) · Supervisa sesiones activas (WEB/MÓVIL), bloqueos y vinculación Google Authenticator.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onPress={() => {
              setClientForm(INITIAL_CLIENT_FORM);
              setClientErrors({});
              setCreateClientOpen(true);
            }}
          >
            <UserPlus className="h-4 w-4" />
            Registrar perfil CLIENTE completo
          </Button>
          <Button
            variant="primary"
            onPress={() => {
              setCreateErrors({});
              setNewRol('ADMIN');
              setCreateOpen(true);
            }}
          >
            <ShieldPlus className="h-4 w-4" />
            Crear usuario / ADMIN
          </Button>
        </div>
      </div>

      <Card className="border border-[var(--border)] bg-[var(--surface)]">
        <Card.Content className="space-y-3 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <TextField variant="secondary">
              <Label>Correo electrónico</Label>
              <Input
                value={correoFiltro}
                placeholder="Ej. @outlook.com o @gmail.com"
                onChange={(e) => {
                  setCorreoFiltro(e.target.value);
                  setPage(0);
                }}
              />
            </TextField>

            <TextField variant="secondary">
              <Label>ID Cliente</Label>
              <Input
                type="number"
                min={1}
                value={clienteIdFiltro}
                placeholder="Ej. 12"
                onChange={(e) => {
                  setClienteIdFiltro(e.target.value);
                  setPage(0);
                }}
              />
            </TextField>

            <Select
              fullWidth
              variant="secondary"
              selectedKey={rolFiltro}
              onSelectionChange={(k) => {
                setRolFiltro(String(k || 'TODOS') as 'TODOS' | RolUsuario);
                setPage(0);
              }}
            >
              <Label>Rol</Label>
              <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="TODOS" textValue="Todos">Todos<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="ADMIN" textValue="ADMIN">Administradores<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="CLIENTE" textValue="CLIENTE">Clientes<ListBox.ItemIndicator /></ListBox.Item>
                </ListBox>
              </Select.Popover>
            </Select>

            <Select
              fullWidth
              variant="secondary"
              selectedKey={activoFiltro}
              onSelectionChange={(k) => {
                setActivoFiltro(String(k || 'TODOS') as 'TODOS' | 'TRUE' | 'FALSE');
                setPage(0);
              }}
            >
              <Label>Estado de cuenta</Label>
              <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="TODOS" textValue="Todos">Todos<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="TRUE" textValue="Activos">Solo activos<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="FALSE" textValue="Inactivos">Solo inactivos<ListBox.ItemIndicator /></ListBox.Item>
                </ListBox>
              </Select.Popover>
            </Select>

            <Select
              fullWidth
              variant="secondary"
              selectedKey={bloqueadoFiltro}
              onSelectionChange={(k) => {
                setBloqueadoFiltro(String(k || 'TODOS') as 'TODOS' | 'TRUE' | 'FALSE');
                setPage(0);
              }}
            >
              <Label>Bloqueo por intentos</Label>
              <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="TODOS" textValue="Todos">Todos<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="TRUE" textValue="Bloqueados">Solo bloqueados<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="FALSE" textValue="Sin bloqueo">Sin bloqueo<ListBox.ItemIndicator /></ListBox.Item>
                </ListBox>
              </Select.Popover>
            </Select>

            <Select
              fullWidth
              variant="secondary"
              selectedKey={totpFiltro}
              onSelectionChange={(k) => {
                setTotpFiltro(String(k || 'TODOS') as 'TODOS' | 'TRUE' | 'FALSE');
                setPage(0);
              }}
            >
              <Label>Google Authenticator (2FA)</Label>
              <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="TODOS" textValue="Todos">Todos<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="TRUE" textValue="Vinculado">QR Vinculado<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="FALSE" textValue="Pendiente QR">Pendiente de escanear<ListBox.ItemIndicator /></ListBox.Item>
                </ListBox>
              </Select.Popover>
            </Select>

            <Select
              fullWidth
              variant="secondary"
              selectedKey={sesionFiltro}
              onSelectionChange={(k) => {
                setSesionFiltro(String(k || 'TODOS') as 'TODOS' | 'TRUE' | 'FALSE');
                setPage(0);
              }}
            >
              <Label>Sesión simultánea</Label>
              <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="TODOS" textValue="Todas">Todas<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="TRUE" textValue="En línea">Con sesión activa<ListBox.ItemIndicator /></ListBox.Item>
                  <ListBox.Item id="FALSE" textValue="Sin sesión">Sin sesión activa<ListBox.ItemIndicator /></ListBox.Item>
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
        <LoadingScreen message="Cargando usuarios..." />
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Sin usuarios coincidentes"
          description="No se encontraron usuarios con los criterios de búsqueda proporcionados."
        />
      ) : (
        <Card className="overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-secondary)] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">ID / Cliente</th>
                  <th className="px-4 py-3">Correo / Rol</th>
                  <th className="px-4 py-3">Seguridad (Estado / 2FA)</th>
                  <th className="px-4 py-3">Sesión en vivo</th>
                  <th className="px-4 py-3 text-right">Acciones rápidas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-mono text-xs">
                      U:{u.id} {u.clienteId ? `· C:${u.clienteId}` : '· Sin cliente'}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{u.correo}</p>
                      <div className="mt-1">
                        <StatusBadge status={u.rol} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={u.activo} />
                        {u.bloqueado && <StatusBadge status="BLOQUEADA" />}
                        <Chip color={u.totpHabilitado ? 'success' : 'warning'} variant="soft" size="sm">
                          <Chip.Label>{u.totpHabilitado ? '2FA OK' : 'QR Pendiente'}</Chip.Label>
                        </Chip>
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--muted)]">
                        Alta: {formatDateTime(u.fechaCreacion)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {u.sesionActiva ? (
                        <div>
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                            <Activity className="h-3.5 w-3.5" />
                            Activa ({u.plataformaActiva || 'WEB'})
                          </span>
                          <p className="text-[11px] text-[var(--muted)]">{formatDateTime(u.fechaInicioSesion)}</p>
                        </div>
                      ) : (
                        <span className="text-[var(--muted)]">Desconectado</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {u.bloqueado && (
                          <Button
                            size="sm"
                            variant="outline"
                            isDisabled={submitting}
                            aria-label="Desbloquear usuario"
                            onPress={() => void handleQuickAction(u, { desbloquear: true }, 'Usuario desbloqueado')}
                          >
                            <Unlock className="h-3.5 w-3.5 text-emerald-500" />
                          </Button>
                        )}
                        {u.sesionActiva && (
                          <Button
                            size="sm"
                            variant="outline"
                            isDisabled={submitting}
                            aria-label="Forzar cierre de sesión"
                            onPress={() =>
                              void handleQuickAction(u, { forzarCierreSesion: true }, 'Sesión remota cerrada')
                            }
                          >
                            <LogOut className="h-3.5 w-3.5 text-red-500" />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          isDisabled={submitting}
                          aria-label="Restablecer QR 2FA"
                          onPress={() =>
                            void handleQuickAction(
                              u,
                              { resetear2fa: true },
                              '2FA restablecido (mostrará nuevo QR al entrar)',
                            )
                          }
                        >
                          <QrCode className="h-3.5 w-3.5 text-[#b38600] dark:text-[#FFC93C]" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onPress={() => {
                            setEditUser(u);
                            setEditCorreo(u.correo);
                            setEditCorreoError(null);
                            setEditRol(u.rol);
                            setEditActivo(u.activo);
                            setEditDesbloquear(Boolean(u.bloqueado));
                            setEditForzarCierre(false);
                            setEditResetear2fa(false);
                            setEditNuevaPassword('');
                            setEditPassError(null);
                          }}
                        >
                          <UserCog className="h-3.5 w-3.5" />
                          Editar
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

      <Modal isOpen={createOpen} onOpenChange={setCreateOpen}>
        <Modal.Backdrop>
          <Modal.Container size="md" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>Crear usuario administrativo</Modal.Heading>
              </Modal.Header>
              <form onSubmit={handleCreateAdmin}>
                <Modal.Body className="space-y-4">
                  <TextField isRequired isInvalid={Boolean(createErrors.correo)} variant="secondary">
                    <Label>Correo electrónico</Label>
                    <Input type="email" value={newCorreo} onChange={(e) => setNewCorreo(e.target.value)} />
                    {createErrors.correo && <FieldError>{createErrors.correo}</FieldError>}
                  </TextField>

                  <TextField isRequired isInvalid={Boolean(createErrors.password)} variant="secondary">
                    <Label>Contraseña segura</Label>
                    <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                    {createErrors.password && <FieldError>{createErrors.password}</FieldError>}
                  </TextField>

                  <Select
                    isRequired
                    fullWidth
                    variant="secondary"
                    selectedKey={newRol}
                    onSelectionChange={(k) => setNewRol(String(k || 'ADMIN') as RolUsuario)}
                  >
                    <Label>Rol asignado</Label>
                    <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        {ROL_OPTIONS.map((op) => (
                          <ListBox.Item key={op.id} id={op.id} textValue={op.label}>
                            {op.label}
                            <ListBox.ItemIndicator />
                          </ListBox.Item>
                        ))}
                      </ListBox>
                    </Select.Popover>
                  </Select>
                </Modal.Body>
                <Modal.Footer>
                  <Button type="button" variant="outline" onPress={() => setCreateOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" variant="primary" isDisabled={submitting}>
                    {submitting ? 'Creando...' : 'Crear usuario'}
                  </Button>
                </Modal.Footer>
              </form>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      <Modal
        isOpen={editUser !== null}
        onOpenChange={(open) => {
          if (!open) setEditUser(null);
        }}
      >
        <Modal.Backdrop>
          <Modal.Container size="md" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>Editar usuario: {editUser?.correo}</Modal.Heading>
              </Modal.Header>
              <form onSubmit={handleUpdateUser}>
                <Modal.Body className="space-y-4">
                  {isSelfEdit && (
                    <Alert status="accent">
                      <Alert.Indicator />
                      <Alert.Content>
                        <Alert.Description>
                          Estás editando tu propia cuenta de administrador. Por seguridad no puedes degradar tu rol ni desactivar tu acceso.
                        </Alert.Description>
                      </Alert.Content>
                    </Alert>
                  )}

                  <TextField isRequired isInvalid={Boolean(editCorreoError)} variant="secondary">
                    <Label>Correo electrónico</Label>
                    <Input
                      type="email"
                      value={editCorreo}
                      onChange={(e) => {
                        setEditCorreo(e.target.value);
                        setEditCorreoError(null);
                      }}
                    />
                    {editCorreoError && <FieldError>{editCorreoError}</FieldError>}
                  </TextField>

                  <Select
                    fullWidth
                    isDisabled={isSelfEdit}
                    variant="secondary"
                    selectedKey={editRol}
                    onSelectionChange={(k) => setEditRol(String(k || 'CLIENTE') as RolUsuario)}
                  >
                    <Label>Rol del usuario</Label>
                    <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        {ROL_OPTIONS.map((op) => (
                          <ListBox.Item key={op.id} id={op.id} textValue={op.label}>
                            {op.label}
                            <ListBox.ItemIndicator />
                          </ListBox.Item>
                        ))}
                      </ListBox>
                    </Select.Popover>
                  </Select>

                  <Switch isDisabled={isSelfEdit} isSelected={editActivo} onChange={setEditActivo}>
                    <Switch.Content className="inline-flex cursor-pointer items-center gap-2.5">
                      <Switch.Control><Switch.Thumb /></Switch.Control>
                      <Label className="cursor-pointer">Usuario activo</Label>
                    </Switch.Content>
                  </Switch>

                  <Switch isSelected={editDesbloquear} onChange={setEditDesbloquear}>
                    <Switch.Content className="inline-flex cursor-pointer items-center gap-2.5">
                      <Switch.Control><Switch.Thumb /></Switch.Control>
                      <Label className="inline-flex cursor-pointer items-center gap-1.5">
                        <Unlock className="h-3.5 w-3.5" /> Desbloquear intentos fallidos
                      </Label>
                    </Switch.Content>
                  </Switch>

                  <Switch isSelected={editForzarCierre} onChange={setEditForzarCierre}>
                    <Switch.Content className="inline-flex cursor-pointer items-center gap-2.5">
                      <Switch.Control><Switch.Thumb /></Switch.Control>
                      <Label className="cursor-pointer">Cerrar sesión activa inmediatamente</Label>
                    </Switch.Content>
                  </Switch>

                  <Switch isSelected={editResetear2fa} onChange={setEditResetear2fa}>
                    <Switch.Content className="inline-flex cursor-pointer items-center gap-2.5">
                      <Switch.Control><Switch.Thumb /></Switch.Control>
                      <Label className="inline-flex cursor-pointer items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#FFC93C]" /> Restablecer QR de Google Authenticator
                      </Label>
                    </Switch.Content>
                  </Switch>

                  <TextField isInvalid={Boolean(editPassError)} variant="secondary">
                    <Label>Nueva contraseña (opcional)</Label>
                    <Input
                      type="password"
                      placeholder="Dejar vacío para conservar la actual"
                      value={editNuevaPassword}
                      onChange={(e) => {
                        setEditNuevaPassword(e.target.value);
                        setEditPassError(null);
                      }}
                    />
                    {editPassError && <FieldError>{editPassError}</FieldError>}
                  </TextField>
                </Modal.Body>
                <Modal.Footer>
                  <Button type="button" variant="outline" onPress={() => setEditUser(null)}>
                    Cancelar
                  </Button>
                  <Button type="submit" variant="primary" isDisabled={submitting}>
                    {submitting ? 'Guardando...' : 'Aplicar cambios'}
                  </Button>
                </Modal.Footer>
              </form>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      <Modal isOpen={createClientOpen} onOpenChange={setCreateClientOpen}>
        <Modal.Backdrop>
          <Modal.Container size="lg" scroll="inside" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>Registrar perfil CLIENTE completo</Modal.Heading>
              </Modal.Header>
              <form onSubmit={handleCreateClient}>
                <Modal.Body className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TextField isRequired isInvalid={Boolean(clientErrors.nombre)} variant="secondary">
                      <Label>Nombre</Label>
                      <Input value={clientForm.nombre} onChange={(e) => setClientForm((p) => ({ ...p, nombre: e.target.value }))} />
                      {clientErrors.nombre && <FieldError>{clientErrors.nombre}</FieldError>}
                    </TextField>
                    <TextField isInvalid={Boolean(clientErrors.segundoNombre)} variant="secondary">
                      <Label>Segundo nombre</Label>
                      <Input value={clientForm.segundoNombre || ''} onChange={(e) => setClientForm((p) => ({ ...p, segundoNombre: e.target.value }))} />
                      {clientErrors.segundoNombre && <FieldError>{clientErrors.segundoNombre}</FieldError>}
                    </TextField>
                    <TextField isRequired isInvalid={Boolean(clientErrors.apellidoPaterno)} variant="secondary">
                      <Label>Apellido paterno</Label>
                      <Input value={clientForm.apellidoPaterno} onChange={(e) => setClientForm((p) => ({ ...p, apellidoPaterno: e.target.value }))} />
                      {clientErrors.apellidoPaterno && <FieldError>{clientErrors.apellidoPaterno}</FieldError>}
                    </TextField>
                    <TextField isRequired isInvalid={Boolean(clientErrors.apellidoMaterno)} variant="secondary">
                      <Label>Apellido materno</Label>
                      <Input value={clientForm.apellidoMaterno} onChange={(e) => setClientForm((p) => ({ ...p, apellidoMaterno: e.target.value }))} />
                      {clientErrors.apellidoMaterno && <FieldError>{clientErrors.apellidoMaterno}</FieldError>}
                    </TextField>
                    <TextField isRequired isInvalid={Boolean(clientErrors.fechaNacimiento)} variant="secondary">
                      <Label>Fecha de nacimiento</Label>
                      <Input type="date" value={clientForm.fechaNacimiento} onChange={(e) => setClientForm((p) => ({ ...p, fechaNacimiento: e.target.value }))} />
                      {clientErrors.fechaNacimiento && <FieldError>{clientErrors.fechaNacimiento}</FieldError>}
                    </TextField>
                    <TextField isRequired isInvalid={Boolean(clientErrors.curp)} variant="secondary">
                      <Label>CURP</Label>
                      <Input maxLength={18} value={clientForm.curp} onChange={(e) => setClientForm((p) => ({ ...p, curp: e.target.value.toUpperCase() }))} />
                      {clientErrors.curp && <FieldError>{clientErrors.curp}</FieldError>}
                    </TextField>
                    <TextField isRequired isInvalid={Boolean(clientErrors.rfc)} variant="secondary">
                      <Label>RFC</Label>
                      <Input maxLength={13} value={clientForm.rfc} onChange={(e) => setClientForm((p) => ({ ...p, rfc: e.target.value.toUpperCase() }))} />
                      {clientErrors.rfc && <FieldError>{clientErrors.rfc}</FieldError>}
                    </TextField>
                    <Select fullWidth variant="secondary" selectedKey={clientForm.sexo} onSelectionChange={(k) => setClientForm((p) => ({ ...p, sexo: String(k || 'MASCULINO') }))}>
                      <Label>Sexo</Label>
                      <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                      <Select.Popover>
                        <ListBox>
                          {SEXO_OPTIONS.map((o) => <ListBox.Item key={o.id} id={o.id} textValue={o.label}>{o.label}<ListBox.ItemIndicator /></ListBox.Item>)}
                        </ListBox>
                      </Select.Popover>
                    </Select>
                    <Select fullWidth variant="secondary" selectedKey={clientForm.nacionalidad} onSelectionChange={(k) => setClientForm((p) => ({ ...p, nacionalidad: String(k || 'MEXICANA') }))}>
                      <Label>Nacionalidad</Label>
                      <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                      <Select.Popover>
                        <ListBox>
                          {NACIONALIDAD_OPTIONS.map((o) => <ListBox.Item key={o.id} id={o.id} textValue={o.label}>{o.label}<ListBox.ItemIndicator /></ListBox.Item>)}
                        </ListBox>
                      </Select.Popover>
                    </Select>
                    <Select fullWidth variant="secondary" selectedKey={clientForm.estadoCivil} onSelectionChange={(k) => setClientForm((p) => ({ ...p, estadoCivil: String(k || 'SOLTERO') }))}>
                      <Label>Estado civil</Label>
                      <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                      <Select.Popover>
                        <ListBox>
                          {ESTADO_CIVIL_OPTIONS.map((o) => <ListBox.Item key={o.id} id={o.id} textValue={o.label}>{o.label}<ListBox.ItemIndicator /></ListBox.Item>)}
                        </ListBox>
                      </Select.Popover>
                    </Select>
                    <TextField isRequired isInvalid={Boolean(clientErrors.correoElectronico)} variant="secondary">
                      <Label>Correo electrónico</Label>
                      <Input type="email" value={clientForm.correoElectronico} onChange={(e) => setClientForm((p) => ({ ...p, correoElectronico: e.target.value }))} />
                      {clientErrors.correoElectronico && <FieldError>{clientErrors.correoElectronico}</FieldError>}
                    </TextField>
                    <TextField isRequired isInvalid={Boolean(clientErrors.password)} variant="secondary">
                      <Label>Contraseña</Label>
                      <Input type="password" value={clientForm.password} onChange={(e) => setClientForm((p) => ({ ...p, password: e.target.value }))} />
                      {clientErrors.password && <FieldError>{clientErrors.password}</FieldError>}
                    </TextField>
                    <TextField isRequired isInvalid={Boolean(clientErrors.confirmPassword)} variant="secondary">
                      <Label>Confirmar contraseña</Label>
                      <Input type="password" value={clientForm.confirmPassword || ''} onChange={(e) => setClientForm((p) => ({ ...p, confirmPassword: e.target.value }))} />
                      {clientErrors.confirmPassword && <FieldError>{clientErrors.confirmPassword}</FieldError>}
                    </TextField>
                    <TextField isRequired isInvalid={Boolean(clientErrors.telefonoMovil)} variant="secondary">
                      <Label>Teléfono móvil (10 dígitos)</Label>
                      <Input maxLength={10} value={clientForm.telefonoMovil} onChange={(e) => setClientForm((p) => ({ ...p, telefonoMovil: e.target.value.replace(/\D/g, '').slice(0, 10) }))} />
                      {clientErrors.telefonoMovil && <FieldError>{clientErrors.telefonoMovil}</FieldError>}
                    </TextField>
                    <TextField isInvalid={Boolean(clientErrors.telefonoAlternativo)} variant="secondary">
                      <Label>Teléfono alternativo</Label>
                      <Input maxLength={10} value={clientForm.telefonoAlternativo || ''} onChange={(e) => setClientForm((p) => ({ ...p, telefonoAlternativo: e.target.value.replace(/\D/g, '').slice(0, 10) }))} />
                      {clientErrors.telefonoAlternativo && <FieldError>{clientErrors.telefonoAlternativo}</FieldError>}
                    </TextField>
                    <TextField isRequired isInvalid={Boolean(clientErrors.ocupacion)} variant="secondary">
                      <Label>Ocupación</Label>
                      <Input value={clientForm.ocupacion} onChange={(e) => setClientForm((p) => ({ ...p, ocupacion: e.target.value }))} />
                      {clientErrors.ocupacion && <FieldError>{clientErrors.ocupacion}</FieldError>}
                    </TextField>
                    <TextField isRequired isInvalid={Boolean(clientErrors.empresa)} variant="secondary">
                      <Label>Empresa</Label>
                      <Input value={clientForm.empresa} onChange={(e) => setClientForm((p) => ({ ...p, empresa: e.target.value }))} />
                      {clientErrors.empresa && <FieldError>{clientErrors.empresa}</FieldError>}
                    </TextField>
                    <TextField isRequired isInvalid={Boolean(clientErrors.ingresoMensual)} variant="secondary">
                      <Label>Ingreso mensual (MXN)</Label>
                      <Input type="text" inputMode="decimal" placeholder="Ej. 15,000.00" value={clientForm.ingresoMensual} onChange={(e) => setClientForm((p) => ({ ...p, ingresoMensual: formatThousandsInput(e.target.value) }))} />
                      {clientErrors.ingresoMensual && <FieldError>{clientErrors.ingresoMensual}</FieldError>}
                    </TextField>
                    <TextField isRequired isInvalid={Boolean(clientErrors.calle)} variant="secondary">
                      <Label>Calle</Label>
                      <Input value={clientForm.calle} onChange={(e) => setClientForm((p) => ({ ...p, calle: e.target.value }))} />
                      {clientErrors.calle && <FieldError>{clientErrors.calle}</FieldError>}
                    </TextField>
                    <TextField isRequired isInvalid={Boolean(clientErrors.numeroExterior)} variant="secondary">
                      <Label>Número exterior</Label>
                      <Input value={clientForm.numeroExterior} onChange={(e) => setClientForm((p) => ({ ...p, numeroExterior: e.target.value }))} />
                      {clientErrors.numeroExterior && <FieldError>{clientErrors.numeroExterior}</FieldError>}
                    </TextField>
                    <TextField variant="secondary">
                      <Label>Número interior</Label>
                      <Input value={clientForm.numeroInterior || ''} onChange={(e) => setClientForm((p) => ({ ...p, numeroInterior: e.target.value }))} />
                    </TextField>
                    <Select fullWidth variant="secondary" selectedKey={clientForm.pais} onSelectionChange={(k) => setClientForm((p) => ({ ...p, pais: String(k || 'MEXICO') }))}>
                      <Label>País</Label>
                      <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                      <Select.Popover>
                        <ListBox>
                          {PAIS_OPTIONS.map((o) => <ListBox.Item key={o.id} id={o.id} textValue={o.label}>{o.label}<ListBox.ItemIndicator /></ListBox.Item>)}
                        </ListBox>
                      </Select.Popover>
                    </Select>
                  </div>
                  <CpAddressSelector
                    codigoPostal={clientForm.codigoPostal}
                    colonia={clientForm.colonia}
                    municipio={clientForm.municipio}
                    estado={clientForm.estado}
                    errors={clientErrors}
                    onChange={(patch) => setClientForm((p) => ({ ...p, ...patch }))}
                  />
                </Modal.Body>
                <Modal.Footer>
                  <Button type="button" variant="outline" onPress={() => setCreateClientOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" variant="primary" isDisabled={submitting}>
                    {submitting ? 'Registrando...' : 'Registrar cliente'}
                  </Button>
                </Modal.Footer>
              </form>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  );
}
