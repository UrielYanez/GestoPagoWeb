import { Alert, Button, Card } from '@heroui/react';
import { Package, ReceiptText, Shield, UserCheck, Users, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiError } from '@/core/http/apiClient';
import { adminApi } from '@/modules/admin/data/adminApi';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import type { AdminResumenResponseDto } from '@/shared/types/api';
import { formatCurrency } from '@/shared/utils/format';

export function AdminDashboardPage() {
  const [resumen, setResumen] = useState<AdminResumenResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .getSummary()
      .then(setResumen)
      .catch((err) => setErrorMsg(extractApiError(err).message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingScreen message="Cargando métricas globales..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Shield className="h-6 w-6 text-[#FFC93C]" />
            Panel de Administración Total
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Supervisión global de usuarios, clientes, cuentas bancarias, productos y auditoría de pagos.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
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
                  Las métricas de cuentas y transacciones están al día; el conteo de productos aparecerá cuando se restablezca la conexión con el catálogo.
                </Alert.Description>
              </Alert.Content>
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="border border-[#3E4148] bg-[#2B2D31] text-white">
              <Card.Content className="p-5">
                <p className="text-xs uppercase text-[#D9DADC]">Saldo global en cuentas</p>
                <p className="mt-2 text-3xl font-extrabold text-[#FFC93C]">
                  {formatCurrency(resumen.saldoGlobalCuentas)}
                </p>
                <p className="mt-1 text-xs text-[#D9DADC]">{resumen.totalCuentas} cuentas registradas</p>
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
                  Activos: {resumen.clientesActivos}
                </p>
              </Card.Content>
            </Card>

            <Card className="border border-[var(--border)] bg-[var(--surface)]">
              <Card.Content className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase text-[var(--muted)]">Usuarios y Admins</p>
                  <Users className="h-4 w-4 text-[#FFC93C]" />
                </div>
                <p className="mt-2 text-2xl font-bold">{resumen.totalUsuarios}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Administradores: {resumen.totalAdmins}
                </p>
              </Card.Content>
            </Card>

            <Card className="border border-[var(--border)] bg-[var(--surface)]">
              <Card.Content className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase text-[var(--muted)]">Transacciones totales</p>
                  <ReceiptText className="h-4 w-4 text-[#FFC93C]" />
                </div>
                <p className="mt-2 text-2xl font-bold">{resumen.totalTransacciones}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Exitosas: {resumen.transaccionesExitosas} · Rechazadas: {resumen.transaccionesRechazadas} · Pendientes: {resumen.transaccionesPendientes}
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
                <Link to="/admin/productos" className="mt-1 inline-block text-xs underline">
                  Administrar catálogo
                </Link>
              </Card.Content>
            </Card>

            <Card className="border border-[var(--border)] bg-[var(--surface)]">
              <Card.Content className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase text-[var(--muted)]">Accesos rápidos</p>
                  <Wallet className="h-4 w-4 text-[#FFC93C]" />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link to="/admin/clientes">
                    <Button size="sm" variant="outline">Clientes</Button>
                  </Link>
                  <Link to="/admin/cuentas">
                    <Button size="sm" variant="outline">Cuentas</Button>
                  </Link>
                  <Link to="/admin/transacciones">
                    <Button size="sm" variant="outline">Auditoría</Button>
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
