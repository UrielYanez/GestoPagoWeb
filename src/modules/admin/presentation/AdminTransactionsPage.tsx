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
import { Download, Eye, FileSpreadsheet, RefreshCw, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { extractApiError } from '@/core/http/apiClient';
import { adminApi } from '@/modules/admin/data/adminApi';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { TransactionDetailModal } from '@/shared/components/TransactionDetailModal';
import type { ComprobantePagoResponseDto } from '@/shared/types/api';
import { formatCurrency, formatDateTime } from '@/shared/utils/format';
import { downloadTransactionReceiptPdf } from '@/shared/utils/receiptPdf';

function escapeCsv(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  return `"${s.replaceAll('"', '""')}"`;
}

export function AdminTransactionsPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ComprobantePagoResponseDto[]>([]);

  const [correo, setCorreo] = useState(searchParams.get('correo') || '');
  const [numeroCuenta, setNumeroCuenta] = useState(searchParams.get('numeroCuenta') || '');
  const [upc, setUpc] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState('TODOS');
  const [montoMin, setMontoMin] = useState('');
  const [montoMax, setMontoMax] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [conciliatingUpc, setConciliatingUpc] = useState<string | null>(null);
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
        busqueda: busqueda.trim() || undefined,
        estado,
        montoMin: montoMin.trim() ? Number(montoMin) : undefined,
        montoMax: montoMax.trim() ? Number(montoMax) : undefined,
        fechaInicio: fechaInicio || undefined,
        fechaFin: fechaFin || undefined,
        page,
        size: 15,
      });
      setItems(res.contenido || []);
      setTotalPages(res.totalPaginas || 0);
      setTotalElements(res.totalElementos || 0);
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [correo, numeroCuenta, upc, busqueda, estado, montoMin, montoMax, fechaInicio, fechaFin, page]);

  useEffect(() => {
    const t = setTimeout(() => void loadTx(), 200);
    return () => clearTimeout(t);
  }, [loadTx]);

  const handleConciliate = async (targetUpc: string) => {
    setConciliatingUpc(targetUpc);
    try {
      const updated = await adminApi.conciliateTransaction(targetUpc);
      toast.success('Conciliación ejecutada', {
        description: `Estado actual: ${updated.estadoTransaccion}`,
      });
      setDetail((prev) => (prev?.upc === targetUpc ? updated : prev));
      await loadTx();
    } catch (err) {
      toast.danger('No se pudo conciliar', { description: extractApiError(err).message });
    } finally {
      setConciliatingUpc(null);
    }
  };

  const handleExportCsv = () => {
    if (items.length === 0) {
      toast.warning('No hay registros visibles para exportar');
      return;
    }
    const headers = [
      'ID',
      'Fecha',
      'Titular',
      'Correo',
      'Cuenta',
      'Producto',
      'Servicio',
      'UPC',
      'Autorizacion',
      'Telefono/Referencia',
      'Monto',
      'Estado',
      'Mensaje',
    ];
    const rows = items.map((t) => [
      t.transaccionId,
      formatDateTime(t.fechaTransaccion),
      t.nombreTitular || '',
      t.correoTitular || '',
      t.numeroCuenta,
      t.nombreProducto || t.idProducto,
      t.nombreServicio || t.idServicio,
      t.upc,
      t.numAutorizacion || '',
      t.telefono || t.referencia || '',
      t.monto.toFixed(2),
      t.estadoTransaccion,
      t.mensajeRespuesta || '',
    ]);
    const csv = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Transacciones_GestoPago_Pag${page + 1}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Archivo CSV exportado');
  };

  const resetFilters = () => {
    setCorreo('');
    setNumeroCuenta('');
    setUpc('');
    setBusqueda('');
    setEstado('TODOS');
    setMontoMin('');
    setMontoMax('');
    setFechaInicio('');
    setFechaFin('');
    setPage(0);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Auditoría Global de Transacciones</h1>
          <p className="text-sm text-[var(--muted)]">
            {totalElements} movimiento(s) · Registro completo de pagos exitosos, rechazos con motivo, conciliaciones y exportaciones.
          </p>
        </div>
        <Button variant="outline" isDisabled={items.length === 0} onPress={handleExportCsv}>
          <FileSpreadsheet className="h-4 w-4" />
          Exportar CSV (página)
        </Button>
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
          <TextField variant="secondary">
            <Label>Producto, servicio, tel. o ref.</Label>
            <Input value={busqueda} placeholder="Telcel, Netflix, 428..." onChange={(e) => { setBusqueda(e.target.value); setPage(0); }} />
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
          <div className="grid grid-cols-2 gap-2">
            <TextField variant="secondary">
              <Label>Monto mín.</Label>
              <Input type="number" min={0} value={montoMin} onChange={(e) => { setMontoMin(e.target.value); setPage(0); }} />
            </TextField>
            <TextField variant="secondary">
              <Label>Monto máx.</Label>
              <Input type="number" min={0} value={montoMax} onChange={(e) => { setMontoMax(e.target.value); setPage(0); }} />
            </TextField>
          </div>
          <TextField variant="secondary">
            <Label>Fecha inicio</Label>
            <Input type="date" value={fechaInicio} onChange={(e) => { setFechaInicio(e.target.value); setPage(0); }} />
          </TextField>
          <div className="flex items-end gap-2">
            <TextField variant="secondary" className="flex-1">
              <Label>Fecha fin</Label>
              <Input type="date" value={fechaFin} onChange={(e) => { setFechaFin(e.target.value); setPage(0); }} />
            </TextField>
            <Button type="button" size="sm" variant="ghost" onPress={resetFilters} aria-label="Limpiar filtros">
              <X className="h-4 w-4" />
            </Button>
          </div>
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
        <Card className="overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-secondary)] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Titular / Cuenta</th>
                  <th className="px-4 py-3">Producto / UPC / Ref</th>
                  <th className="px-4 py-3">Monto</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {items.map((tx) => (
                  <tr key={tx.transaccionId}>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--muted)]">{formatDateTime(tx.fechaTransaccion)}</td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold">{tx.nombreTitular || '—'}</p>
                      <p className="text-[var(--muted)]">{tx.correoTitular} · {tx.numeroCuenta}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold">{tx.nombreProducto || `Prod #${tx.idProducto}`}</p>
                      <p className="font-mono text-[var(--muted)]">
                        {tx.upc}
                        {tx.telefono ? ` · Tel: ${tx.telefono}` : ''}
                        {tx.referencia ? ` · Ref: ${tx.referencia}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-bold">{formatCurrency(tx.monto)}</td>
                    <td className="px-4 py-3"><StatusBadge status={tx.estadoTransaccion} /></td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        {tx.estadoTransaccion === 'PENDIENTE_CONCILIACION' && tx.upc && (
                          <Button
                            size="sm"
                            variant="outline"
                            isDisabled={conciliatingUpc === tx.upc}
                            onPress={() => void handleConciliate(tx.upc)}
                          >
                            <RefreshCw className={`h-3.5 w-3.5 ${conciliatingUpc === tx.upc ? 'animate-spin' : ''}`} />
                            Conciliar
                          </Button>
                        )}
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
        onConciliate={(targetUpc) => void handleConciliate(targetUpc)}
        isConciliating={Boolean(detail && conciliatingUpc === detail.upc)}
      />
    </div>
  );
}
