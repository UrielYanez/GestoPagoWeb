import {
  Alert,
  Button,
  Card,
  Input,
  Label,
  ListBox,
  Select,
  TextField,
  toast,
} from '@heroui/react';
import { Download, Eye } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '@/core/http/apiClient';
import { adminApi } from '@/modules/admin/data/adminApi';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { TransactionDetailModal } from '@/shared/components/TransactionDetailModal';
import type { ComprobantePagoResponseDto } from '@/shared/types/api';
import { formatCurrency, formatDateTime } from '@/shared/utils/format';
import { downloadTransactionReceiptPdf } from '@/shared/utils/receiptPdf';

export function AdminTransactionsPage() {
  const [items, setItems] = useState<ComprobantePagoResponseDto[]>([]);
  const [correo, setCorreo] = useState('');
  const [numeroCuenta, setNumeroCuenta] = useState('');
  const [upc, setUpc] = useState('');
  const [estado, setEstado] = useState('TODOS');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [detail, setDetail] = useState<ComprobantePagoResponseDto | null>(null);

  const loadTx = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await adminApi.searchTransactions({
        correo: correo.trim() || undefined,
        numeroCuenta: numeroCuenta.trim() || undefined,
        upc: upc.trim() || undefined,
        estado,
        page,
        size: 15,
      });
      setItems(res.contenido || []);
      setTotalPages(res.totalPaginas || 0);
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [correo, numeroCuenta, upc, estado, page]);

  useEffect(() => {
    const t = setTimeout(() => void loadTx(), 200);
    return () => clearTimeout(t);
  }, [loadTx]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Auditoría Global de Transacciones</h1>
        <p className="text-sm text-[var(--muted)]">
          Registro completo de pagos exitosos, rechazos de GestoPago con motivo y reembolsos.
        </p>
      </div>

      <Card className="border border-[var(--border)] bg-[var(--surface)]">
        <Card.Content className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextField variant="secondary">
            <Label>Correo del titular</Label>
            <Input value={correo} placeholder="Buscar correo..." onChange={(e) => { setCorreo(e.target.value); setPage(0); }} />
          </TextField>
          <TextField variant="secondary">
            <Label>Número de cuenta</Label>
            <Input value={numeroCuenta} placeholder="10 dígitos" onChange={(e) => { setNumeroCuenta(e.target.value); setPage(0); }} />
          </TextField>
          <TextField variant="secondary">
            <Label>UPC</Label>
            <Input value={upc} placeholder="UPC..." onChange={(e) => { setUpc(e.target.value); setPage(0); }} />
          </TextField>
          <Select fullWidth variant="secondary" selectedKey={estado} onSelectionChange={(k) => { setEstado(String(k || 'TODOS')); setPage(0); }}>
            <Label>Estado</Label>
            <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item id="TODOS" textValue="Todos">Todos<ListBox.ItemIndicator /></ListBox.Item>
                <ListBox.Item id="EXITOSA" textValue="Exitosas">Exitosas<ListBox.ItemIndicator /></ListBox.Item>
                <ListBox.Item id="RECHAZADA" textValue="Rechazadas">Rechazadas<ListBox.ItemIndicator /></ListBox.Item>
                <ListBox.Item id="PENDIENTE_CONCILIACION" textValue="Pendientes">Pendientes<ListBox.ItemIndicator /></ListBox.Item>
              </ListBox>
            </Select.Popover>
          </Select>
        </Card.Content>
      </Card>

      {errorMsg && (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content><Alert.Description>{errorMsg}</Alert.Description></Alert.Content>
        </Alert>
      )}

      {loading ? (
        <LoadingScreen message="Consultando transacciones globales..." />
      ) : (
        <Card className="border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-secondary)] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Titular / Cuenta</th>
                  <th className="px-4 py-3">Producto / UPC</th>
                  <th className="px-4 py-3">Monto</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {items.map((tx) => (
                  <tr key={tx.transaccionId}>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-[var(--muted)]">{formatDateTime(tx.fechaTransaccion)}</td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold">{tx.nombreTitular || '—'}</p>
                      <p className="text-[var(--muted)]">{tx.correoTitular} · {tx.numeroCuenta}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold">{tx.nombreProducto || `Prod #${tx.idProducto}`}</p>
                      <p className="font-mono text-[var(--muted)]">{tx.upc}</p>
                    </td>
                    <td className="px-4 py-3 font-bold">{formatCurrency(tx.monto)}</td>
                    <td className="px-4 py-3"><StatusBadge status={tx.estadoTransaccion} /></td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          isIconOnly
                          aria-label="Descargar comprobante PDF"
                          onPress={() => {
                            const filename = downloadTransactionReceiptPdf(tx);
                            toast.success('Comprobante descargado', { description: filename });
                          }}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="sm" variant="outline" onPress={() => setDetail(tx)}>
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
              <span className="text-xs text-[var(--muted)]">Página {page + 1} de {totalPages}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" isDisabled={page === 0} onPress={() => setPage((p) => p - 1)}>Anterior</Button>
                <Button size="sm" variant="outline" isDisabled={page + 1 >= totalPages} onPress={() => setPage((p) => p + 1)}>Siguiente</Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <TransactionDetailModal
        tx={detail}
        isOpen={detail !== null}
        onOpenChange={(o) => {
          if (!o) setDetail(null);
        }}
      />
    </div>
  );
}
