import { Button, Card } from '@heroui/react';
import { ArrowRight, CreditCard, History, ShoppingBag, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';
import { accountsApi } from '@/modules/accounts/data/accountsApi';
import { historyApi } from '@/modules/history/data/historyApi';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { StatusBadge } from '@/shared/components/StatusBadge';
import type { ComprobantePagoResponseDto, CuentaResponseDto } from '@/shared/types/api';
import { formatCurrency, formatDateTime, maskAccountNumber } from '@/shared/utils/format';

export function DashboardPage() {
  const { session } = useAuth();
  const [cuentas, setCuentas] = useState<CuentaResponseDto[]>([]);
  const [recientes, setRecientes] = useState<ComprobantePagoResponseDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      accountsApi.getMyAccounts().catch(() => []),
      historyApi.getHistory({ estado: 'TODOS', page: 0, size: 5 }).then((r) => r.contenido).catch(() => []),
    ])
      .then(([acc, hist]) => {
        setCuentas(acc);
        setRecientes(hist);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingScreen message="Cargando tu resumen financiero..." />;

  const saldoTotal = cuentas.reduce((sum, c) => sum + (Number(c.saldo) || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            Hola, {session?.nombreCliente || session?.correo}
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Resumen general de tus cuentas, saldos y actividad reciente en GestoPago.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/cuentas">
            <Button variant="outline">
              <Wallet className="h-4 w-4" />
              Ingresar saldo
            </Button>
          </Link>
          <Link to="/catalogo">
            <Button variant="primary">
              <ShoppingBag className="h-4 w-4" />
              Pagar o recargar
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="border border-[#3E4148] bg-[#2B2D31] text-white">
          <Card.Content className="p-5">
            <p className="text-xs uppercase tracking-wider text-[#D9DADC]">Saldo total disponible</p>
            <p className="mt-2 text-3xl font-extrabold text-[#FFC93C]">{formatCurrency(saldoTotal)}</p>
            <p className="mt-2 text-xs text-[#D9DADC]">En {cuentas.length} cuenta(s) vinculada(s)</p>
          </Card.Content>
        </Card>

        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <Card.Content className="flex h-full flex-col justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase text-[var(--muted)]">Catálogo disponible</p>
              <p className="mt-1 text-base font-bold">Recargas, Servicios y Gift Cards</p>
            </div>
            <Link to="/catalogo" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold underline decoration-[#FFC93C] underline-offset-4">
              Explorar catálogo <ArrowRight className="h-4 w-4" />
            </Link>
          </Card.Content>
        </Card>

        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <Card.Content className="flex h-full flex-col justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase text-[var(--muted)]">Movimientos</p>
              <p className="mt-1 text-base font-bold">Historial y conciliación</p>
            </div>
            <Link to="/historial" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold underline decoration-[#FFC93C] underline-offset-4">
              Ver comprobantes <ArrowRight className="h-4 w-4" />
            </Link>
          </Card.Content>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <Card.Header className="flex flex-row items-center justify-between">
            <Card.Title className="flex items-center gap-2 text-base">
              <CreditCard className="h-4 w-4 text-[#FFC93C]" />
              Mis cuentas
            </Card.Title>
            <Link to="/cuentas" className="text-xs font-semibold underline">
              Administrar
            </Link>
          </Card.Header>
          <Card.Content className="space-y-3">
            {cuentas.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3"
              >
                <div>
                  <p className="font-mono text-sm font-bold">{maskAccountNumber(c.numeroCuenta)}</p>
                  <StatusBadge status={c.estatus} />
                </div>
                <p className="text-base font-bold">{formatCurrency(c.saldo)}</p>
              </div>
            ))}
          </Card.Content>
        </Card>

        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <Card.Header className="flex flex-row items-center justify-between">
            <Card.Title className="flex items-center gap-2 text-base">
              <History className="h-4 w-4 text-[#FFC93C]" />
              Últimas transacciones
            </Card.Title>
            <Link to="/historial" className="text-xs font-semibold underline">
              Ver todas
            </Link>
          </Card.Header>
          <Card.Content className="space-y-3">
            {recientes.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">Aún no realizas pagos desde tu cuenta.</p>
            ) : (
              recientes.map((tx) => (
                <div
                  key={tx.transaccionId}
                  className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {tx.nombreProducto || `Producto #${tx.idProducto}`}
                    </p>
                    <p className="text-xs text-[var(--muted)]">{formatDateTime(tx.fechaTransaccion)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{formatCurrency(tx.monto)}</p>
                    <StatusBadge status={tx.estadoTransaccion} />
                  </div>
                </div>
              ))
            )}
          </Card.Content>
        </Card>
      </div>
    </div>
  );
}
