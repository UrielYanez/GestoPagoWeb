import { Alert, Button, Modal, toast } from '@heroui/react';
import { Check, Copy, FileDown, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { ServiceLogo } from '@/shared/components/ServiceLogo';
import { StatusBadge } from '@/shared/components/StatusBadge';
import type { ComprobantePagoResponseDto } from '@/shared/types/api';
import { formatCurrency, formatDateTime } from '@/shared/utils/format';
import { downloadTransactionReceiptPdf } from '@/shared/utils/receiptPdf';

interface TransactionDetailModalProps {
  tx: ComprobantePagoResponseDto | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  holderFallback?: { nombre?: string; correo?: string };
  onConciliate?: (upc: string) => void;
  isConciliating?: boolean;
}

export function TransactionDetailModal({
  tx,
  isOpen,
  onOpenChange,
  holderFallback,
  onConciliate,
  isConciliating = false,
}: TransactionDetailModalProps) {
  const [copiedField, setCopiedField] = useState<'upc' | 'pin' | null>(null);

  if (!tx) {
    return null;
  }

  const enrichedTx: ComprobantePagoResponseDto = {
    ...tx,
    nombreTitular: tx.nombreTitular || holderFallback?.nombre,
    correoTitular: tx.correoTitular || holderFallback?.correo,
  };

  const handleCopy = async (value: string, field: 'upc' | 'pin', label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      toast.success(`${label} copiado al portapapeles`);
      setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 1800);
    } catch {
      toast.warning('No se pudo copiar automáticamente');
    }
  };

  const handleDownload = () => {
    const filename = downloadTransactionReceiptPdf(enrichedTx);
    toast.success('Comprobante descargado', { description: filename });
  };

  const isRechazada = enrichedTx.estadoTransaccion === 'RECHAZADA';

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Backdrop>
        <Modal.Container size="lg" scroll="inside" placement="center">
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading className="flex items-center gap-3 pr-6">
                <ServiceLogo alt={enrichedTx.nombreServicio || 'GestoPago'} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-base font-bold">Detalle de transacción</p>
                  <p className="truncate font-mono text-xs font-normal text-[var(--muted)]">
                    {enrichedTx.upc || 'Sin folio UPC'} · {formatDateTime(enrichedTx.fechaTransaccion)}
                  </p>
                </div>
              </Modal.Heading>
            </Modal.Header>

            <Modal.Body className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                    {enrichedTx.nombreServicio || 'Servicio GestoPago'}
                  </p>
                  <p className="text-base font-bold">
                    {enrichedTx.nombreProducto || `Producto #${enrichedTx.idProducto || 'N/A'}`}
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    {enrichedTx.bandera ? 'Recarga telefónica' : 'Pago de servicio / Gift Card'}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <span className="text-2xl font-extrabold tracking-tight text-[#2B2D31] dark:text-[#FFC93C]">
                    {formatCurrency(enrichedTx.monto)}
                  </span>
                  <StatusBadge status={enrichedTx.estadoTransaccion} />
                </div>
              </div>

              {enrichedTx.pinGiftCard && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FFC93C]/50 bg-[#FFC93C]/15 p-3.5">
                  <div className="min-w-0">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-[#FFC93C]">
                      Código / PIN de activación
                    </span>
                    <strong className="font-mono text-sm break-all">{enrichedTx.pinGiftCard}</strong>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onPress={() => void handleCopy(enrichedTx.pinGiftCard!, 'pin', 'PIN')}
                  >
                    {copiedField === 'pin' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedField === 'pin' ? 'Copiado' : 'Copiar PIN'}
                  </Button>
                </div>
              )}

              {isRechazada && (
                <div className="space-y-2.5">
                  <Alert status="danger">
                    <Alert.Indicator />
                    <Alert.Content>
                      <Alert.Title>Motivo del rechazo</Alert.Title>
                      <Alert.Description>
                        {enrichedTx.mensajeRespuesta || 'La operación fue declinada por el proveedor.'}
                      </Alert.Description>
                    </Alert.Content>
                  </Alert>
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                    Reembolso confirmado: se reintegraron {formatCurrency(enrichedTx.monto)} a la cuenta{' '}
                    <span className="font-mono font-bold">{enrichedTx.numeroCuenta || 'origen'}</span>.
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4 text-sm sm:grid-cols-2">
                {enrichedTx.nombreTitular && (
                  <div>
                    <span className="block text-xs text-[var(--muted)]">Titular</span>
                    <strong>{enrichedTx.nombreTitular}</strong>
                  </div>
                )}
                {enrichedTx.correoTitular && (
                  <div>
                    <span className="block text-xs text-[var(--muted)]">Correo del titular</span>
                    <strong className="break-all text-xs">{enrichedTx.correoTitular}</strong>
                  </div>
                )}
                <div>
                  <span className="block text-xs text-[var(--muted)]">Cuenta origen</span>
                  <strong className="font-mono">{enrichedTx.numeroCuenta || '—'}</strong>
                </div>
                <div>
                  <span className="block text-xs text-[var(--muted)]">Saldo posterior en cuenta</span>
                  <strong>
                    {enrichedTx.nuevoSaldoCuenta !== undefined ? formatCurrency(enrichedTx.nuevoSaldoCuenta) : '—'}
                  </strong>
                </div>
                <div>
                  <span className="block text-xs text-[var(--muted)]">Autorización proveedor</span>
                  <strong className="font-mono">{enrichedTx.numAutorizacion || 'No asignada'}</strong>
                </div>
                <div>
                  <span className="block text-xs text-[var(--muted)]">ID transacción proveedor</span>
                  <strong className="font-mono">{enrichedTx.idTxProveedor || '—'}</strong>
                </div>
                {enrichedTx.telefono && (
                  <div>
                    <span className="block text-xs text-[var(--muted)]">Teléfono destino</span>
                    <strong className="font-mono">{enrichedTx.telefono}</strong>
                  </div>
                )}
                {enrichedTx.referencia && (
                  <div>
                    <span className="block text-xs text-[var(--muted)]">Referencia / Recibo</span>
                    <strong className="font-mono break-all text-xs">{enrichedTx.referencia}</strong>
                  </div>
                )}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block text-xs text-[var(--muted)]">Folio único (UPC)</span>
                    <strong className="font-mono text-xs break-all">{enrichedTx.upc || '—'}</strong>
                  </div>
                  {enrichedTx.upc && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      isIconOnly
                      aria-label="Copiar UPC"
                      onPress={() => void handleCopy(enrichedTx.upc!, 'upc', 'Folio UPC')}
                    >
                      {copiedField === 'upc' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  )}
                </div>
                <div>
                  <span className="block text-xs text-[var(--muted)]">Código de respuesta</span>
                  <strong className="font-mono">{enrichedTx.codigoRespuesta || '—'}</strong>
                </div>
                {enrichedTx.idOperacionCliente && (
                  <div className="sm:col-span-2">
                    <span className="block text-xs text-[var(--muted)]">ID de operación</span>
                    <strong className="font-mono text-xs break-all">{enrichedTx.idOperacionCliente}</strong>
                  </div>
                )}
              </div>

              {!isRechazada && enrichedTx.mensajeRespuesta && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3.5 text-xs">
                  <span className="block font-semibold text-[var(--muted)]">Mensaje de respuesta</span>
                  <p className="mt-1 text-[var(--foreground)]">{enrichedTx.mensajeRespuesta}</p>
                </div>
              )}

              {enrichedTx.leyendaProducto && (
                <div className="rounded-xl border border-[#FFC93C]/50 bg-[#FFC93C]/10 p-3.5 text-xs">
                  <span className="block font-bold uppercase tracking-wider text-amber-800 dark:text-[#FFC93C]">
                    Leyenda e instrucciones del producto
                  </span>
                  <p className="mt-1 whitespace-pre-line text-[var(--foreground)]">
                    {enrichedTx.leyendaProducto}
                  </p>
                </div>
              )}
            </Modal.Body>

            <Modal.Footer className="flex flex-wrap gap-2">
              {onConciliate && enrichedTx.estadoTransaccion === 'PENDIENTE_CONCILIACION' && enrichedTx.upc && (
                <Button
                  type="button"
                  variant="outline"
                  isDisabled={isConciliating}
                  onPress={() => onConciliate(enrichedTx.upc!)}
                >
                  <RefreshCw className={`h-4 w-4 ${isConciliating ? 'animate-spin' : ''}`} />
                  Conciliar ahora
                </Button>
              )}
              <Button type="button" variant="outline" onPress={handleDownload}>
                <FileDown className="h-4 w-4" />
                Descargar PDF
              </Button>
              <Button type="button" variant="primary" onPress={() => onOpenChange(false)}>
                Cerrar
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
