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
import {
  ArrowDownCircle,
  Download,
  Lock,
  Plus,
  ReceiptText,
  Sliders,
  Unlock,
  Wallet,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { extractApiError } from '@/core/http/apiClient';
import { ESTATUS_CUENTA_OPTIONS, validateDepositAmount } from '@/core/validation/validators';
import { adminApi } from '@/modules/admin/data/adminApi';
import { EmptyState } from '@/shared/components/EmptyState';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { StatusBadge } from '@/shared/components/StatusBadge';
import type { CuentaResponseDto, DepositoCuentaResponseDto } from '@/shared/types/api';
import { formatCurrency, formatDateTime, formatThousandsInput, parseFormattedNumber } from '@/shared/utils/format';
import { downloadDepositReceiptPdf } from '@/shared/utils/receiptPdf';

export function AdminAccountsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'depositos' ? 'depositos' : 'cuentas';
  const [activeTab, setActiveTab] = useState<'cuentas' | 'depositos'>(initialTab);

  // Cuentas state
  const [accounts, setAccounts] = useState<CuentaResponseDto[]>([]);
  const [numFiltro, setNumFiltro] = useState(searchParams.get('numeroCuenta') || '');
  const [titularFiltro, setTitularFiltro] = useState('');
  const [clienteIdFiltro, setClienteIdFiltro] = useState(searchParams.get('clienteId') || '');
  const [estatusFiltro, setEstatusFiltro] = useState('TODOS');
  const [saldoMinFiltro, setSaldoMinFiltro] = useState('');
  const [saldoMaxFiltro, setSaldoMaxFiltro] = useState('');
  const [ordenCuentas, setOrdenCuentas] = useState('RECIENTES');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newClienteId, setNewClienteId] = useState('');

  const [depositAccount, setDepositAccount] = useState<CuentaResponseDto | null>(null);
  const [depositMonto, setDepositMonto] = useState('500');
  const [depositConcepto, setDepositConcepto] = useState('');
  const [depositErr, setDepositErr] = useState<string | null>(null);

  const [adjustAccount, setAdjustAccount] = useState<CuentaResponseDto | null>(null);
  const [adjustSaldo, setAdjustSaldo] = useState('');
  const [adjustEstatus, setAdjustEstatus] = useState('ACTIVA');
  const [submitting, setSubmitting] = useState(false);

  // Global deposits audit state
  const [depItems, setDepItems] = useState<DepositoCuentaResponseDto[]>([]);
  const [depCuenta, setDepCuenta] = useState('');
  const [depBusqueda, setDepBusqueda] = useState('');
  const [depFechaInicio, setDepFechaInicio] = useState('');
  const [depFechaFin, setDepFechaFin] = useState('');
  const [depMontoMin, setDepMontoMin] = useState('');
  const [depMontoMax, setDepMontoMax] = useState('');
  const [depTotalDepositado, setDepTotalDepositado] = useState(0);
  const [depTotalOperaciones, setDepTotalOperaciones] = useState(0);
  const [depPromedio, setDepPromedio] = useState(0);
  const [depPage, setDepPage] = useState(0);
  const [depTotalPages, setDepTotalPages] = useState(0);
  const [depLoading, setDepLoading] = useState(false);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const cliId = clienteIdFiltro.trim() ? Number(clienteIdFiltro.trim()) : undefined;
      const res = await adminApi.searchAccounts({
        numeroCuenta: numFiltro.trim() || undefined,
        titular: titularFiltro.trim() || undefined,
        clienteId: cliId && Number.isFinite(cliId) ? cliId : undefined,
        estatus: estatusFiltro === 'TODOS' ? undefined : estatusFiltro,
        saldoMin: saldoMinFiltro.trim() ? Number(saldoMinFiltro) : undefined,
        saldoMax: saldoMaxFiltro.trim() ? Number(saldoMaxFiltro) : undefined,
        ordenarPor: ordenCuentas,
        page,
        size: 15,
      });
      setAccounts(res.contenido || []);
      setTotalPages(res.totalPaginas || 0);
      setTotalElements(res.totalElementos || 0);
    } catch (err) {
      const info = extractApiError(err);
      if (info.status === 404) {
        setAccounts([]);
        setTotalPages(0);
        setTotalElements(0);
      } else {
        setErrorMsg(info.message);
        setAccounts([]);
      }
    } finally {
      setLoading(false);
    }
  }, [numFiltro, titularFiltro, clienteIdFiltro, estatusFiltro, saldoMinFiltro, saldoMaxFiltro, ordenCuentas, page]);

  const loadDeposits = useCallback(async () => {
    setDepLoading(true);
    try {
      const res = await adminApi.getGlobalDeposits({
        numeroCuenta: depCuenta.trim() || undefined,
        busqueda: depBusqueda.trim() || undefined,
        fechaInicio: depFechaInicio || undefined,
        fechaFin: depFechaFin || undefined,
        montoMin: depMontoMin.trim() ? Number(depMontoMin) : undefined,
        montoMax: depMontoMax.trim() ? Number(depMontoMax) : undefined,
        ordenarPor: 'FECHA_DESC',
        page: depPage,
        size: 15,
      });
      setDepItems(res.pagina.contenido || []);
      setDepTotalPages(res.pagina.totalPaginas || 0);
      setDepTotalDepositado(res.totalDepositado || 0);
      setDepTotalOperaciones(res.totalOperaciones || 0);
      setDepPromedio(res.promedioDeposito || 0);
    } catch (err) {
      toast.danger('Error al cargar auditoría de depósitos', { description: extractApiError(err).message });
      setDepItems([]);
    } finally {
      setDepLoading(false);
    }
  }, [depCuenta, depBusqueda, depFechaInicio, depFechaFin, depMontoMin, depMontoMax, depPage]);

  useEffect(() => {
    if (activeTab !== 'cuentas') return;
    const t = setTimeout(() => void loadAccounts(), 200);
    return () => clearTimeout(t);
  }, [activeTab, loadAccounts]);

  useEffect(() => {
    if (activeTab !== 'depositos') return;
    const t = setTimeout(() => void loadDeposits(), 200);
    return () => clearTimeout(t);
  }, [activeTab, loadDeposits]);

  const switchTab = (tab: 'cuentas' | 'depositos') => {
    setActiveTab(tab);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', tab);
      return next;
    });
  };

  const handleCreateForClient = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = Number(newClienteId);
    if (!id || id <= 0) {
      toast.danger('Ingresa un clienteId numérico válido');
      return;
    }
    setSubmitting(true);
    try {
      const created = await adminApi.createAccountForClient(id);
      setCreateOpen(false);
      setNewClienteId('');
      toast.success('Cuenta creada', { description: `Número: ${created.numeroCuenta}` });
      await loadAccounts();
    } catch (err) {
      toast.danger('Error al crear cuenta', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositAccount) return;
    const err = validateDepositAmount(depositMonto);
    if (err) {
      setDepositErr(err);
      return;
    }
    const parsedMonto = parseFormattedNumber(depositMonto);
    setSubmitting(true);
    try {
      await adminApi.depositAccount({
        numeroCuenta: depositAccount.numeroCuenta,
        monto: parsedMonto,
        concepto: depositConcepto.trim() || 'Depósito administrativo',
      });
      setDepositAccount(null);
      toast.success('Depósito aplicado');
      await loadAccounts();
    } catch (errApi) {
      toast.danger('Error en depósito', { description: extractApiError(errApi).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustAccount) return;
    let parsedSaldo: number | undefined;
    if (adjustSaldo.trim() !== '') {
      parsedSaldo = parseFormattedNumber(adjustSaldo);
      if (!Number.isFinite(parsedSaldo) || parsedSaldo < 0) {
        toast.danger('El saldo debe ser un monto numérico mayor o igual a cero');
        return;
      }
    }
    setSubmitting(true);
    try {
      await adminApi.updateAccount({
        numeroCuenta: adjustAccount.numeroCuenta,
        saldo: parsedSaldo,
        estatus: adjustEstatus,
      });
      setAdjustAccount(null);
      toast.success('Cuenta actualizada');
      await loadAccounts();
    } catch (err) {
      toast.danger('Error al actualizar cuenta', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickToggleEstatus = async (c: CuentaResponseDto) => {
    const nextStatus = c.estatus === 'ACTIVA' ? 'BLOQUEADA' : 'ACTIVA';
    setSubmitting(true);
    try {
      await adminApi.updateAccount({ numeroCuenta: c.numeroCuenta, estatus: nextStatus });
      toast.success(`Cuenta ${nextStatus}`, { description: c.numeroCuenta });
      await loadAccounts();
    } catch (err) {
      toast.danger('Error al cambiar estatus', { description: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Administración de Cuentas, Saldos y Depósitos</h1>
          <p className="text-sm text-[var(--muted)]">
            Apertura de cuentas por cliente, abonos atómicos, control de bloqueos y auditoría global de ingresos.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={activeTab === 'cuentas' ? 'primary' : 'outline'}
            onPress={() => switchTab('cuentas')}
          >
            <Wallet className="h-4 w-4" />
            Cuentas ({totalElements})
          </Button>
          <Button
            variant={activeTab === 'depositos' ? 'primary' : 'outline'}
            onPress={() => switchTab('depositos')}
          >
            <ArrowDownCircle className="h-4 w-4" />
            Auditoría de Depósitos
          </Button>
          <Button variant="outline" onPress={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Crear cuenta
          </Button>
        </div>
      </div>

      {activeTab === 'cuentas' ? (
        <>
          <Card className="border border-[var(--border)] bg-[var(--surface)]">
            <Card.Content className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
              <TextField variant="secondary">
                <Label>Número de cuenta (parcial)</Label>
                <Input
                  value={numFiltro}
                  placeholder="Ej. 5734..."
                  onChange={(e) => {
                    setNumFiltro(e.target.value);
                    setPage(0);
                  }}
                />
              </TextField>
              <TextField variant="secondary">
                <Label>Titular o correo</Label>
                <Input
                  value={titularFiltro}
                  placeholder="Nombre, apellido o correo..."
                  onChange={(e) => {
                    setTitularFiltro(e.target.value);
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
                  placeholder="Ej. 5"
                  onChange={(e) => {
                    setClienteIdFiltro(e.target.value);
                    setPage(0);
                  }}
                />
              </TextField>
              <Select
                fullWidth
                variant="secondary"
                selectedKey={estatusFiltro}
                onSelectionChange={(k) => {
                  setEstatusFiltro(String(k || 'TODOS'));
                  setPage(0);
                }}
              >
                <Label>Estatus</Label>
                <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    <ListBox.Item id="TODOS" textValue="Todos">Todos<ListBox.ItemIndicator /></ListBox.Item>
                    {ESTATUS_CUENTA_OPTIONS.map((op) => (
                      <ListBox.Item key={op.id} id={op.id} textValue={op.label}>
                        {op.label}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>
              <TextField variant="secondary">
                <Label>Saldo mínimo (MXN)</Label>
                <Input
                  type="number"
                  min={0}
                  value={saldoMinFiltro}
                  placeholder="0"
                  onChange={(e) => {
                    setSaldoMinFiltro(e.target.value);
                    setPage(0);
                  }}
                />
              </TextField>
              <TextField variant="secondary">
                <Label>Saldo máximo (MXN)</Label>
                <Input
                  type="number"
                  min={0}
                  value={saldoMaxFiltro}
                  placeholder="100000"
                  onChange={(e) => {
                    setSaldoMaxFiltro(e.target.value);
                    setPage(0);
                  }}
                />
              </TextField>
              <Select
                fullWidth
                variant="secondary"
                selectedKey={ordenCuentas}
                onSelectionChange={(k) => {
                  setOrdenCuentas(String(k || 'RECIENTES'));
                  setPage(0);
                }}
              >
                <Label>Ordenar por</Label>
                <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    <ListBox.Item id="RECIENTES" textValue="Más recientes">Más recientes<ListBox.ItemIndicator /></ListBox.Item>
                    <ListBox.Item id="SALDO_DESC" textValue="Mayor saldo">Mayor saldo<ListBox.ItemIndicator /></ListBox.Item>
                    <ListBox.Item id="SALDO_ASC" textValue="Menor saldo">Menor saldo<ListBox.ItemIndicator /></ListBox.Item>
                  </ListBox>
                </Select.Popover>
              </Select>
              <div className="flex items-end">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onPress={() => {
                    setNumFiltro('');
                    setTitularFiltro('');
                    setClienteIdFiltro('');
                    setEstatusFiltro('TODOS');
                    setSaldoMinFiltro('');
                    setSaldoMaxFiltro('');
                    setOrdenCuentas('RECIENTES');
                    setPage(0);
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                  Limpiar filtros
                </Button>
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
            <LoadingScreen message="Cargando cuentas..." />
          ) : accounts.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-6 w-6" />}
              title="Sin cuentas coincidentes"
              description="No se encontraron cuentas bancarias con el criterio ingresado."
            />
          ) : (
            <Card className="overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--border)] bg-[var(--surface-secondary)] text-xs uppercase text-[var(--muted)]">
                    <tr>
                      <th className="px-4 py-3">Número de cuenta</th>
                      <th className="px-4 py-3">Titular</th>
                      <th className="px-4 py-3">Saldo</th>
                      <th className="px-4 py-3">Estatus</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {accounts.map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-3 font-mono font-semibold">{c.numeroCuenta}</td>
                        <td className="px-4 py-3">
                          {c.nombreCliente} <span className="text-xs text-[var(--muted)]">(ID:{c.clienteId})</span>
                        </td>
                        <td className="px-4 py-3 font-bold">{formatCurrency(c.saldo)}</td>
                        <td className="px-4 py-3"><StatusBadge status={c.estatus} /></td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="primary"
                              isDisabled={c.estatus !== 'ACTIVA'}
                              onPress={() => {
                                setDepositAccount(c);
                                setDepositMonto('500');
                                setDepositConcepto('');
                                setDepositErr(null);
                              }}
                            >
                              <ArrowDownCircle className="h-3.5 w-3.5" />
                              Depositar
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onPress={() => {
                                setAdjustAccount(c);
                                setAdjustSaldo(formatThousandsInput(String(c.saldo)));
                                setAdjustEstatus(c.estatus);
                              }}
                            >
                              <Sliders className="h-3.5 w-3.5" />
                              Ajustar
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              isDisabled={submitting}
                              aria-label={c.estatus === 'ACTIVA' ? 'Bloquear cuenta' : 'Activar cuenta'}
                              onPress={() => void handleQuickToggleEstatus(c)}
                            >
                              {c.estatus === 'ACTIVA' ? (
                                <Lock className="h-3.5 w-3.5 text-red-500" />
                              ) : (
                                <Unlock className="h-3.5 w-3.5 text-emerald-500" />
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label="Ver depósitos de cuenta"
                              onPress={() => {
                                setDepCuenta(c.numeroCuenta);
                                setDepPage(0);
                                switchTab('depositos');
                              }}
                            >
                              <ArrowDownCircle className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label="Ver pagos de cuenta"
                              onPress={() => navigate(`/admin/transacciones?numeroCuenta=${c.numeroCuenta}`)}
                            >
                              <ReceiptText className="h-3.5 w-3.5" />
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
                  <span className="text-xs text-[var(--muted)]">Página {page + 1} de {totalPages}</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" isDisabled={page === 0} onPress={() => setPage((p) => p - 1)}>Anterior</Button>
                    <Button size="sm" variant="outline" isDisabled={page + 1 >= totalPages} onPress={() => setPage((p) => p + 1)}>Siguiente</Button>
                  </div>
                </div>
              )}
            </Card>
          )}
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card className="border border-[var(--border)] bg-[var(--surface)]">
              <Card.Content className="p-4">
                <p className="text-xs uppercase text-[var(--muted)]">Total depositado (filtro)</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(depTotalDepositado)}
                </p>
              </Card.Content>
            </Card>
            <Card className="border border-[var(--border)] bg-[var(--surface)]">
              <Card.Content className="p-4">
                <p className="text-xs uppercase text-[var(--muted)]">Operaciones</p>
                <p className="mt-1 text-2xl font-bold">{depTotalOperaciones}</p>
              </Card.Content>
            </Card>
            <Card className="border border-[var(--border)] bg-[var(--surface)]">
              <Card.Content className="p-4">
                <p className="text-xs uppercase text-[var(--muted)]">Promedio por depósito</p>
                <p className="mt-1 text-2xl font-bold">{formatCurrency(depPromedio)}</p>
              </Card.Content>
            </Card>
          </div>

          <Card className="border border-[var(--border)] bg-[var(--surface)]">
            <Card.Content className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
              <TextField variant="secondary">
                <Label>Número de cuenta</Label>
                <Input
                  value={depCuenta}
                  placeholder="10 dígitos..."
                  onChange={(e) => {
                    setDepCuenta(e.target.value);
                    setDepPage(0);
                  }}
                />
              </TextField>
              <TextField variant="secondary">
                <Label>Folio o concepto</Label>
                <Input
                  value={depBusqueda}
                  placeholder="DEP-... o concepto"
                  onChange={(e) => {
                    setDepBusqueda(e.target.value);
                    setDepPage(0);
                  }}
                />
              </TextField>
              <div className="grid grid-cols-2 gap-2">
                <TextField variant="secondary">
                  <Label>Monto mín.</Label>
                  <Input type="number" min={0} value={depMontoMin} onChange={(e) => { setDepMontoMin(e.target.value); setDepPage(0); }} />
                </TextField>
                <TextField variant="secondary">
                  <Label>Monto máx.</Label>
                  <Input type="number" min={0} value={depMontoMax} onChange={(e) => { setDepMontoMax(e.target.value); setDepPage(0); }} />
                </TextField>
              </div>
              <TextField variant="secondary">
                <Label>Fecha inicio</Label>
                <Input type="date" value={depFechaInicio} onChange={(e) => { setDepFechaInicio(e.target.value); setDepPage(0); }} />
              </TextField>
              <TextField variant="secondary">
                <Label>Fecha fin</Label>
                <Input type="date" value={depFechaFin} onChange={(e) => { setDepFechaFin(e.target.value); setDepPage(0); }} />
              </TextField>
              <div className="flex items-end">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onPress={() => {
                    setDepCuenta('');
                    setDepBusqueda('');
                    setDepFechaInicio('');
                    setDepFechaFin('');
                    setDepMontoMin('');
                    setDepMontoMax('');
                    setDepPage(0);
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                  Limpiar filtros
                </Button>
              </div>
            </Card.Content>
          </Card>

          {depLoading ? (
            <LoadingScreen message="Cargando auditoría de depósitos..." />
          ) : depItems.length === 0 ? (
            <EmptyState
              icon={<ArrowDownCircle className="h-6 w-6" />}
              title="Sin depósitos registrados"
              description="No se encontraron abonos con los criterios indicados."
            />
          ) : (
            <Card className="overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--border)] bg-[var(--surface-secondary)] text-xs uppercase text-[var(--muted)]">
                    <tr>
                      <th className="px-4 py-3">Fecha / Folio</th>
                      <th className="px-4 py-3">Cuenta / Titular</th>
                      <th className="px-4 py-3">Origen / Realizado por</th>
                      <th className="px-4 py-3">Monto</th>
                      <th className="px-4 py-3">Saldo ant. → nuevo</th>
                      <th className="px-4 py-3 text-right">Comprobante</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {depItems.map((dep) => (
                      <tr key={dep.id}>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-mono font-semibold">{dep.folio}</p>
                          <p className="text-[var(--muted)]">{formatDateTime(dep.fechaDeposito)}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-mono font-semibold">{dep.numeroCuenta}</p>
                          <p className="text-[var(--muted)]">{dep.nombreTitular || dep.correoTitular || '—'}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-medium">{dep.concepto || dep.origen}</p>
                          <p className="text-[var(--muted)]">{dep.realizadoPor || dep.origen}</p>
                        </td>
                        <td className="px-4 py-3 font-bold text-emerald-600 dark:text-emerald-400">
                          +{formatCurrency(dep.monto)}
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--muted)]">
                          {formatCurrency(dep.saldoAnterior)} → <strong className="text-[var(--foreground)]">{formatCurrency(dep.saldoNuevo)}</strong>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onPress={() => {
                              const file = downloadDepositReceiptPdf(dep);
                              toast.success('Comprobante descargado', { description: file });
                            }}
                          >
                            <Download className="h-3.5 w-3.5" />
                            PDF
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {depTotalPages > 1 && (
                <div className="flex items-center justify-between border-t border-[var(--border)] px-4 py-3">
                  <span className="text-xs text-[var(--muted)]">Página {depPage + 1} de {depTotalPages}</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" isDisabled={depPage === 0} onPress={() => setDepPage((p) => p - 1)}>Anterior</Button>
                    <Button size="sm" variant="outline" isDisabled={depPage + 1 >= depTotalPages} onPress={() => setDepPage((p) => p + 1)}>Siguiente</Button>
                  </div>
                </div>
              )}
            </Card>
          )}
        </>
      )}

      <Modal isOpen={createOpen} onOpenChange={setCreateOpen}>
        <Modal.Backdrop>
          <Modal.Container size="sm" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header><Modal.Heading>Crear cuenta bancaria</Modal.Heading></Modal.Header>
              <form onSubmit={handleCreateForClient}>
                <Modal.Body>
                  <TextField isRequired variant="secondary">
                    <Label>ID del cliente titular</Label>
                    <Input type="number" min={1} value={newClienteId} onChange={(e) => setNewClienteId(e.target.value)} />
                  </TextField>
                </Modal.Body>
                <Modal.Footer>
                  <Button type="button" variant="outline" onPress={() => setCreateOpen(false)}>Cancelar</Button>
                  <Button type="submit" variant="primary" isDisabled={submitting}>Crear</Button>
                </Modal.Footer>
              </form>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      <Modal isOpen={depositAccount !== null} onOpenChange={(o) => { if (!o) setDepositAccount(null); }}>
        <Modal.Backdrop>
          <Modal.Container size="sm" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header><Modal.Heading>Depositar a {depositAccount?.numeroCuenta}</Modal.Heading></Modal.Header>
              <form onSubmit={handleDeposit}>
                <Modal.Body className="space-y-4">
                  <TextField isRequired isInvalid={Boolean(depositErr)} variant="secondary">
                    <Label>Monto (MXN)</Label>
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={depositMonto}
                      onChange={(e) => setDepositMonto(formatThousandsInput(e.target.value))}
                    />
                    {depositErr && <FieldError>{depositErr}</FieldError>}
                  </TextField>
                  <TextField variant="secondary">
                    <Label>Concepto del abono (opcional)</Label>
                    <Input
                      placeholder="Depósito administrativo"
                      value={depositConcepto}
                      onChange={(e) => setDepositConcepto(e.target.value)}
                    />
                  </TextField>
                </Modal.Body>
                <Modal.Footer>
                  <Button type="button" variant="outline" onPress={() => setDepositAccount(null)}>Cancelar</Button>
                  <Button type="submit" variant="primary" isDisabled={submitting}>Depositar</Button>
                </Modal.Footer>
              </form>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      <Modal isOpen={adjustAccount !== null} onOpenChange={(o) => { if (!o) setAdjustAccount(null); }}>
        <Modal.Backdrop>
          <Modal.Container size="sm" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header><Modal.Heading>Ajustar cuenta {adjustAccount?.numeroCuenta}</Modal.Heading></Modal.Header>
              <form onSubmit={handleAdjust}>
                <Modal.Body className="space-y-4">
                  <TextField variant="secondary">
                    <Label>Saldo (MXN)</Label>
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={adjustSaldo}
                      onChange={(e) => setAdjustSaldo(formatThousandsInput(e.target.value))}
                    />
                  </TextField>
                  <Select fullWidth variant="secondary" selectedKey={adjustEstatus} onSelectionChange={(k) => setAdjustEstatus(String(k || 'ACTIVA'))}>
                    <Label>Estatus operativo</Label>
                    <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        {ESTATUS_CUENTA_OPTIONS.map((op) => (
                          <ListBox.Item key={op.id} id={op.id} textValue={op.label}>{op.label}<ListBox.ItemIndicator /></ListBox.Item>
                        ))}
                      </ListBox>
                    </Select.Popover>
                  </Select>
                </Modal.Body>
                <Modal.Footer>
                  <Button type="button" variant="outline" onPress={() => setAdjustAccount(null)}>Cancelar</Button>
                  <Button type="submit" variant="primary" isDisabled={submitting}>Guardar ajuste</Button>
                </Modal.Footer>
              </form>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  );
}
