import { Alert, Button, Card } from '@heroui/react';
import {
  Activity,
  ArrowDownCircle,
  Package,
  ReceiptText,
  RefreshCw,
  Shield,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiError } from '@/core/http/apiClient';
import { adminApi } from '@/modules/admin/data/adminApi';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import type { AdminResumenResponseDto } from '@/shared/types/api';
import { formatCurrency } from '@/shared/utils/format';

export function AdminDashboardPage() {
  const [resumen, setResumen] = useState<AdminResumenResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSummary = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMsg(null);
    try {
      const data = await adminApi.getSummary();
      setResumen(data);
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary(false);
  }, [loadSummary]);

  if (loading) return <LoadingScreen message="Cargando métricas globales..." />;

  const pctExitosas = resumen && resumen.totalTransacciones > 0
    ? Math.round((resumen.transaccionesExitosas / resumen.totalTransacciones) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Shield className="h-6 w-6 text-[#FFC93C]" />
            Panel de Administración Total
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Supervisión global en tiempo real de usuarios, sesiones, clientes, cuentas, depósitos, catálogo y pagos.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" isDisabled={refreshing} onPress={() => void loadSummary(true)}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
          <Link to="/admin/usuarios">
            <Button variant="primary">Gestionar usuarios / admins</Button>
          </Link>
          <Link to="/admin/productos">
            <Button variant="outline">Catálogo productos</Button>
          </Link>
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

      {resumen && (
        <>
          {!resumen.catalogoDisponible && (
            <Alert status="warning">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>Catálogo de productos sin respuesta</Alert.Title>
                <Alert.Description>
                  Las métricas de cuentas y transacciones están al día; el conteo de productos aparecerá cuando se restablezca la conexión con MongoDB.
                </Alert.Description>
              </Alert.Content>
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="border border-[#3E4148] bg-[#2B2D31] text-white">
              <Card.Content className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs uppercase text-[#D9DADC]">Saldo global en cuentas</p>
                  <Wallet className="h-4 w-4 text-[#FFC93C]" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-[#FFC93C]">
                  {formatCurrency(resumen.saldoGlobalCuentas)}
                </p>
                <p className="mt-1 text-xs text-[#D9DADC]">
                  {resumen.totalCuentas} cuentas · Activas: {resumen.cuentasActivas ?? '—'} · Bloq: {resumen.cuentasBloqueadas ?? 0} · Inact: {resumen.cuentasInactivas ?? 0}
                </p>
                <Link to="/admin/cuentas" className="mt-2 inline-block text-xs font-semibold text-[#FFC93C] underline">
                  Administrar cuentas →
                </Link>
              </Card.Content>
            </Card>

            <Card className="border border-[var(--border)] bg-[var(--surface)]">
              <Card.Content className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase text-[var(--muted)]">Transacciones y volumen</p>
                  <ReceiptText className="h-4 w-4 text-[#FFC93C]" />
                </div>
                <p className="mt-2 text-2xl font-bold">
                  {formatCurrency(resumen.montoTotalTransaccionesExitosas ?? 0)}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {resumen.totalTransacciones} ops · Éxito: {resumen.transaccionesExitosas} ({pctExitosas}%) · Rech: {resumen.transaccionesRechazadas} · Pend: {resumen.transaccionesPendientes}
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-secondary)]">
                  <div className="h-full bg-emerald-500" style={{ width: `${pctExitosas}%` }} />
                </div>
              </Card.Content>
            </Card>

            <Card className="border border-[var(--border)] bg-[var(--surface)]">
              <Card.Content className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase text-[var(--muted)]">Depósitos acumulados</p>
                  <ArrowDownCircle className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="mt-2 text-2xl font-bold">
                  {formatCurrency(resumen.montoTotalDepositos ?? 0)}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {resumen.totalDepositos ?? 0} abonos registrados
                </p>
                <Link to="/admin/cuentas?tab=depositos" className="mt-2 inline-block text-xs underline">
                  Ver auditoría de depósitos
                </Link>
              </Card.Content>
            </Card>

            <Card className="border border-[var(--border)] bg-[var(--surface)]">
              <Card.Content className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase text-[var(--muted)]">Clientes</p>
                  <UserCheck className="h-4 w-4 text-[#FFC93C]" />
                </div>
                <p className="mt-2 text-2xl font-bold">{resumen.totalClientes}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Activos: {resumen.clientesActivos} · Inactivos: {resumen.clientesInactivos ?? Math.max(0, resumen.totalClientes - resumen.clientesActivos)}
                </p>
                <Link to="/admin/clientes" className="mt-2 inline-block text-xs underline">
                  Gestionar clientes
                </Link>
              </Card.Content>
            </Card>

            <Card className="border border-[var(--border)] bg-[var(--surface)]">
              <Card.Content className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase text-[var(--muted)]">Usuarios, Admins y Sesiones</p>
                  <Users className="h-4 w-4 text-[#FFC93C]" />
                </div>
                <p className="mt-2 text-2xl font-bold">{resumen.totalUsuarios}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Admins: {resumen.totalAdmins} · Activos: {resumen.usuariosActivos ?? '—'} · Bloqueados: {resumen.usuariosBloqueados ?? 0}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <Activity className="h-3.5 w-3.5" />
                  {resumen.sesionesActivas ?? 0} sesión(es) en vivo
                </p>
              </Card.Content>
            </Card>

            <Card className="border border-[var(--border)] bg-[var(--surface)]">
              <Card.Content className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase text-[var(--muted)]">Productos catálogo</p>
                  <Package className="h-4 w-4 text-[#FFC93C]" />
                </div>
                <p className="mt-2 text-2xl font-bold">
                  {resumen.catalogoDisponible ? resumen.totalProductos : 'N/D'}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Activos: {resumen.productosActivos ?? '—'} · Inactivos: {resumen.productosInactivos ?? 0}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Link to="/admin/productos" className="text-xs underline">
                    Catálogo
                  </Link>
                  <Link to="/admin/transacciones" className="text-xs underline">
                    Auditoría pagos
                  </Link>
                </div>
              </Card.Content>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
