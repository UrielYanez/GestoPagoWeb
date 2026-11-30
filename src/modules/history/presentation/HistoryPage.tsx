import {
  Alert,
  Button,
  Card,
  Label,
  ListBox,
  Select,
  Tabs,
  toast,
} from '@heroui/react';
import { Download, Eye, History, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/core/auth/AuthContext';
import { extractApiError } from '@/core/http/apiClient';
import { accountsApi } from '@/modules/accounts/data/accountsApi';
import { historyApi } from '@/modules/history/data/historyApi';
import { paymentsApi } from '@/modules/payments/data/paymentsApi';
import { EmptyState } from '@/shared/components/EmptyState';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { TransactionDetailModal } from '@/shared/components/TransactionDetailModal';
import type { ComprobantePagoResponseDto, CuentaResponseDto } from '@/shared/types/api';
import { formatCurrency, formatDateTime } from '@/shared/utils/format';
import { downloadTransactionReceiptPdf } from '@/shared/utils/receiptPdf';

export function HistoryPage() {
  const { session, refreshSession } = useAuth();
  const [cuentas, setCuentas] = useState<CuentaResponseDto[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>('ALL');
  const [estadoTab, setEstadoTab] = useState<string>('TODOS');
  const [page, setPage] = useState(0);

  const [items, setItems] = useState<ComprobantePagoResponseDto[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedTx, setSelectedTx] = useState<ComprobantePagoResponseDto | null>(null);
  const [conciliatingUpc, setConciliatingUpc] = useState<string | null>(null);

  useEffect(() => {
    accountsApi
      .getMyAccounts()
      .then(setCuentas)
      .catch(() => {
      });
  }, []);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await historyApi.getHistory({
        numeroCuenta: selectedAccount !== 'ALL' ? selectedAccount : undefined,
        estado: estadoTab,
        page,
        size: 10,
      });
      setItems(res.contenido || []);
      setTotalPages(res.totalPaginas || 0);
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [selectedAccount, estadoTab, page]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleConciliate = async (upc: string) => {
    setConciliatingUpc(upc);
    try {
      const updated = await paymentsApi.conciliatePayment({ upc });
      toast.success('Conciliación actualizada', {
        description: `Estado final: ${updated.estadoTransaccion}`,
      });
      setSelectedTx((prev) => (prev && prev.upc === upc ? updated : prev));
      await loadHistory();
      await refreshSession();
    } catch (err) {
      toast.warning('Conciliación', { description: extractApiError(err).message });
    } finally {
      setConciliatingUpc(null);
    }
  };

  const handleDownloadPdf = (tx: ComprobantePagoResponseDto) => {
    const filename = downloadTransactionReceiptPdf({
      ...tx,
      nombreTitular: tx.nombreTitular || session?.nombreCliente,
      correoTitular: tx.correoTitular || session?.correo,
    });
    toast.success('Comprobante descargado', { description: filename });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Historial de transacciones y conciliación</h1>
          <p className="text-sm text-[var(--muted)]">
            Consulta tus comprobantes exitosos, rechazos sanitizados con reembolso y operaciones pendientes.
          </p>
        </div>

        <div className="w-full sm:w-64">
          <Select
            fullWidth
            variant="secondary"
            selectedKey={selectedAccount}
            onSelectionChange={(k) => {
              setSelectedAccount(String(k || 'ALL'));
              setPage(0);
            }}
          >
            <Label>Filtrar por cuenta</Label>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item id="ALL" textValue="Todas mis cuentas">
                  Todas mis cuentas
                  <ListBox.ItemIndicator />
                </ListBox.Item>
                {cuentas.map((c) => (
                  <ListBox.Item key={c.numeroCuenta} id={c.numeroCuenta} textValue={c.numeroCuenta}>
                    {c.numeroCuenta} ({formatCurrency(c.saldo)})
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
        </div>
      </div>

      <Tabs
        selectedKey={estadoTab}
        onSelectionChange={(k) => {
          setEstadoTab(String(k));
          setPage(0);
        }}
      >
        <Tabs.ListContainer>
          <Tabs.List aria-label="Estado de transacciones">
            <Tabs.Tab id="TODOS">
              Todas
              <Tabs.Indicator />
            </Tabs.Tab>
            <Tabs.Tab id="EXITOSA">
              Exitosas
              <Tabs.Indicator />
            </Tabs.Tab>
            <Tabs.Tab id="RECHAZADA">
              Rechazadas (Reembolsadas)
              <Tabs.Indicator />
            </Tabs.Tab>
            <Tabs.Tab id="PENDIENTE_CONCILIACION">
              Pendientes
              <Tabs.Indicator />
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>

      {errorMsg && (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{errorMsg}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      {loading ? (
        <LoadingScreen message="Consultando historial..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title="Sin transacciones registradas"
          description="No hay movimientos que coincidan con el filtro seleccionado."
        />
      ) : (
        <Card className="border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-secondary)] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Producto / Servicio</th>
                  <th className="px-4 py-3">Cuenta</th>
                  <th className="px-4 py-3">Monto</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {items.map((tx) => (
                  <tr key={tx.transaccionId} className="hover:bg-[var(--surface-secondary)]/50">
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-[var(--muted)]">
                      {formatDateTime(tx.fechaTransaccion)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{tx.nombreProducto || `Producto #${tx.idProducto}`}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {tx.nombreServicio || `Servicio #${tx.idServicio}`} · UPC: {tx.upc}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{tx.numeroCuenta}</td>
                    <td className="px-4 py-3 font-semibold">{formatCurrency(tx.monto)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={tx.estadoTransaccion} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        {tx.estadoTransaccion === 'PENDIENTE_CONCILIACION' && (
                          <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            isDisabled={conciliatingUpc === tx.upc}
                            onPress={() => void handleConciliate(tx.upc)}
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Conciliar
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          isIconOnly
                          aria-label="Descargar comprobante PDF"
                          onPress={() => handleDownloadPdf(tx)}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onPress={() => setSelectedTx(tx)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Detalle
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
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  isDisabled={page === 0}
                  onPress={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Anterior
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  isDisabled={page + 1 >= totalPages}
                  onPress={() => setPage((p) => p + 1)}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <TransactionDetailModal
        tx={selectedTx}
        isOpen={selectedTx !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedTx(null);
        }}
        holderFallback={{ nombre: session?.nombreCliente, correo: session?.correo }}
        onConciliate={(upc) => void handleConciliate(upc)}
        isConciliating={conciliatingUpc === selectedTx?.upc}
      />
    </div>
  );
}
