import {
  Alert,
  Button,
  Card,
  Checkbox,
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
  AlertTriangle,
  CheckCircle2,
  FileDown,
  Minus,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, type AuthSession } from '@/core/auth/AuthContext';
import { getCartUnitPrice, supportsMultipleQuantity, useCart, type CartItem } from '@/core/cart/CartContext';
import { extractApiError } from '@/core/http/apiClient';
import { validateOtp6, validatePaymentInput, type ValidationErrors } from '@/core/validation/validators';
import { accountsApi } from '@/modules/accounts/data/accountsApi';
import { paymentsApi } from '@/modules/payments/data/paymentsApi';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { EmptyState } from '@/shared/components/EmptyState';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { OtpCodeInput } from '@/shared/components/OtpCodeInput';
import { ServiceLogo } from '@/shared/components/ServiceLogo';
import { StatusBadge } from '@/shared/components/StatusBadge';
import type {
  CatProductJsonDto,
  CuentaResponseDto,
  ResultadoCarritoPagoResponseDto,
  ResultadoItemCarritoDto,
} from '@/shared/types/api';
import { formatCurrency } from '@/shared/utils/format';
import { downloadTransactionReceiptPdf, type ReceiptPdfData } from '@/shared/utils/receiptPdf';

type BatchOutcome =
  | { type: 'NONE' }
  | { type: 'RESULT'; result: ResultadoCarritoPagoResponseDto }
  | { type: 'ERROR'; message: string };

function buildBatchItemReceipt(
  item: ResultadoItemCarritoDto,
  numeroCuenta: string,
  nuevoSaldoCuenta: number,
  session?: AuthSession | null
): ReceiptPdfData {
  return {
    numeroCuenta,
    idProducto: item.idProducto,
    nombreProducto: item.nombreProducto,
    nombreServicio: item.nombreServicio,
    numAutorizacion: item.numAutorizacion,
    upc: item.upc || '',
    pinGiftCard: item.pinGiftCard,
    monto: item.monto,
    nuevoSaldoCuenta,
    codigoRespuesta: item.estado === 'EXITOSA' ? 'APROBADO' : item.estado === 'RECHAZADA' ? 'RECHAZADO' : item.estado,
    mensajeRespuesta: item.mensaje || '',
    estadoTransaccion: item.estado,
    fechaTransaccion: new Date().toISOString(),
    nombreTitular: session?.nombreCliente,
    correoTitular: session?.correo,
    leyendaProducto: item.leyendaProducto,
  };
}

function resolveTipoOperacion(product: CatProductJsonDto): 'RECARGA' | 'GIFTCARD' | 'PAGO_SERVICIO' {
  if (product.tipoOperacionSugerido === 'COMPRA_PIN' || product.tipoOperacionSugerido === 'GIFTCARD') {
    return 'GIFTCARD';
  }
  if (product.tipoOperacionSugerido === 'PAGO_SERVICIO') {
    return 'PAGO_SERVICIO';
  }
  return 'RECARGA';
}

export function PaymentCheckoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session, refreshSession } = useAuth();
  const {
    items,
    selectedItems,
    selectedUnitsCount,
    selectedTotal,
    addItem,
    incrementItem,
    decrementItem,
    removeItem,
    toggleSelect,
    toggleSelectAll,
    updateItemFields,
    refreshCart,
    clearCart,
  } = useCart();

  const initialProduct = (location.state as { product?: CatProductJsonDto } | null)?.product ?? null;
  const handledInitialRef = useRef<string | null>(null);

  const [cuentas, setCuentas] = useState<CuentaResponseDto[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [loadingInit, setLoadingInit] = useState(true);

  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [itemErrors, setItemErrors] = useState<Record<string, ValidationErrors>>({});

  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [outcome, setOutcome] = useState<BatchOutcome>({ type: 'NONE' });
  const [outcomeModalOpen, setOutcomeModalOpen] = useState(false);

  useEffect(() => {
    if (initialProduct && handledInitialRef.current !== initialProduct.idProducto) {
      handledInitialRef.current = initialProduct.idProducto;
      addItem(initialProduct);
    }
  }, [initialProduct, addItem]);

  useEffect(() => {
    accountsApi
      .getMyAccounts()
      .then((list) => {
        const activas = list.filter((c) => c.estatus === 'ACTIVA');
        setCuentas(activas);
        if (activas.length > 0) {
          setSelectedAccount(activas[0].numeroCuenta);
        }
      })
      .catch((err) => {
        toast.danger('No se pudieron cargar tus cuentas', { description: extractApiError(err).message });
      })
      .finally(() => setLoadingInit(false));
  }, []);

  if (loadingInit) return <LoadingScreen message="Preparando tu carrito de compras..." />;

  const cuentaObj = cuentas.find((c) => c.numeroCuenta === selectedAccount);
  const saldoInsuficiente = cuentaObj ? Number(cuentaObj.saldo) < selectedTotal : false;
  const allSelected = items.length > 0 && selectedItems.length === items.length;

  const validateSelectedItems = (): boolean => {
    let valid = true;
    setAccountError(null);
    if (!selectedAccount.trim()) {
      setAccountError('Debes seleccionar una cuenta origen.');
      valid = false;
    }
    if (selectedItems.length === 0) {
      toast.warning('Selecciona al menos un producto del carrito para continuar.');
      return false;
    }
    if (selectedUnitsCount > 25) {
      toast.warning('Máximo 25 unidades por operación.', {
        description: 'Desmarca algunos productos o reduce las cantidades.',
      });
      return false;
    }

    const nextItemErrors: Record<string, ValidationErrors> = {};
    for (const item of selectedItems) {
      const esMontoVariable =
        Boolean(item.product.esMontoVariable) ||
        item.product.tipoFront === '2' ||
        !item.product.precio ||
        item.product.precio === 0;
      const errs = validatePaymentInput({
        numeroCuenta: selectedAccount,
        tipoOperacion: resolveTipoOperacion(item.product),
        esMontoVariable,
        precioCatalogo: Number(item.product.precio || 0),
        montoIngresado: item.montoVariable,
        telefono: item.telefono,
        referencia: item.referencia,
      });
      if (Object.keys(errs).length > 0) {
        nextItemErrors[item.product.idProducto] = errs;
        valid = false;
      }
    }
    setItemErrors(nextItemErrors);
    return valid;
  };

  const handleOpenConfirm = () => {
    if (!validateSelectedItems()) return;
    if (saldoInsuficiente) {
      toast.danger('Saldo insuficiente', {
        description: 'Selecciona otra cuenta o agrega saldo antes de continuar.',
      });
      return;
    }
    const errPin = validateOtp6(pin, 'código de Google Authenticator');
    if (errPin) {
      setPinError(errPin);
      return;
    }
    setOutcome({ type: 'NONE' });
    setConfirmOpen(true);
  };

  const handleConfirmPay = async () => {
    if (!validateSelectedItems()) {
      setConfirmOpen(false);
      return;
    }
    const errPin = validateOtp6(pin, 'código de Google Authenticator');
    if (errPin) {
      setPinError(errPin);
      setConfirmOpen(false);
      return;
    }

    setSubmitting(true);
    try {
      const result = await paymentsApi.processCart({
        numeroCuenta: selectedAccount,
        pin: pin.trim(),
        items: selectedItems.map((item) => ({
          idServicio: item.product.idServicio,
          idProducto: item.product.idProducto,
          precio: Number(getCartUnitPrice(item).toFixed(2)),
          bandera: resolveTipoOperacion(item.product) === 'RECARGA',
          telefono: item.telefono.trim() || undefined,
          referencia: item.referencia.trim() || undefined,
          cantidad: item.quantity,
        })),
      });

      setConfirmOpen(false);
      setOutcome({ type: 'RESULT', result });
      setOutcomeModalOpen(true);
      setPin('');

      await refreshCart();

      const refreshed = await accountsApi.getMyAccounts();
      setCuentas(refreshed.filter((c) => c.estatus === 'ACTIVA'));
      await refreshSession();

      if (result.totalRechazados === 0 && result.totalPendientes === 0) {
        toast.success('Compra completada exitosamente');
      } else if (result.totalExitosos > 0) {
        toast.warning('Lote procesado parcialmente');
      }
    } catch (err) {
      setConfirmOpen(false);
      const info = extractApiError(err);
      setOutcome({ type: 'ERROR', message: info.message });
      setOutcomeModalOpen(true);
      setPin('');
      const refreshed = await accountsApi.getMyAccounts().catch(() => cuentas);
      setCuentas(refreshed.filter((c) => c.estatus === 'ACTIVA'));
      await refreshSession();
    } finally {
      setSubmitting(false);
    }
  };

  const renderCartItemCard = (item: CartItem) => {
    const tipoOperacion = resolveTipoOperacion(item.product);
    const allowMultiQty = supportsMultipleQuantity(item.product);
    const esVariable =
      Boolean(item.product.esMontoVariable) ||
      item.product.tipoFront === '2' ||
      !item.product.precio ||
      item.product.precio === 0;
    const unitPrice = getCartUnitPrice(item);
    const displayQuantity = allowMultiQty ? item.quantity : 1;
    const errs = itemErrors[item.product.idProducto] || {};

    const clearFieldError = (field: string) => {
      if (!errs[field]) return;
      setItemErrors((prev) => ({
        ...prev,
        [item.product.idProducto]: { ...prev[item.product.idProducto], [field]: '' },
      }));
    };

    return (
      <Card
        key={item.product.idProducto}
        className={`border transition-colors ${
          item.selected ? 'border-[var(--border)] bg-[var(--surface)]' : 'border-dashed border-[var(--border)] bg-[var(--surface)] opacity-75'
        }`}
      >
        <Card.Content className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <div className="pt-1">
                <Checkbox
                  isSelected={item.selected}
                  aria-label={`Seleccionar ${item.product.producto}`}
                  onChange={() => toggleSelect(item.product.idProducto)}
                >
                  <Checkbox.Content>
                    <Checkbox.Control>
                      <Checkbox.Indicator />
                    </Checkbox.Control>
                  </Checkbox.Content>
                </Checkbox>
              </div>
              <ServiceLogo src={item.product.imagenUrl} alt={item.product.servicio} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold uppercase text-[var(--muted)]">
                  {item.product.servicio}
                </p>
                <p className="truncate text-base font-bold">{item.product.producto}</p>
                <p className="truncate text-xs text-[var(--muted)]">{item.product.nombreCategoria}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <StatusBadge status={tipoOperacion} />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                isIconOnly
                aria-label="Eliminar del carrito"
                onPress={() => removeItem(item.product.idProducto)}
              >
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3.5 py-2.5">
            {allowMultiQty ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--muted)]">Cantidad:</span>
                <div className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    isIconOnly
                    aria-label="Disminuir cantidad"
                    onPress={() => decrementItem(item.product.idProducto)}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </Button>
                  <span className="min-w-8 text-center font-mono text-sm font-bold">{displayQuantity}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    isIconOnly
                    aria-label="Aumentar cantidad"
                    isDisabled={displayQuantity >= 10}
                    onPress={() => incrementItem(item.product.idProducto)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--muted)]">Cantidad:</span>
                <span className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold">
                  1 unidad
                </span>
                <span className="text-[11px] text-[var(--muted)]">1 por operación</span>
              </div>
            )}

            <div className="text-right">
              <p className="text-[11px] text-[var(--muted)]">
                {esVariable
                  ? allowMultiQty
                    ? 'Subtotal variable'
                    : 'Monto del recibo'
                  : allowMultiQty
                    ? `${formatCurrency(unitPrice)} c/u`
                    : 'Importe único'}
              </p>
              <p className="text-base font-bold text-[#2B2D31] dark:text-[#FFC93C]">
                {formatCurrency(unitPrice * displayQuantity)}
              </p>
            </div>
          </div>

          {item.selected && (
            <div className="space-y-3">
              {tipoOperacion === 'RECARGA' && (
                <TextField isRequired fullWidth isInvalid={Boolean(errs.telefono)} variant="secondary">
                  <Label>Número telefónico a recargar (10 dígitos)</Label>
                  <Input
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="5512345678"
                    className="w-full"
                    value={item.telefono}
                    onChange={(e) => {
                      updateItemFields(item.product.idProducto, {
                        telefono: e.target.value.replace(/\D/g, '').slice(0, 10),
                      });
                      clearFieldError('telefono');
                    }}
                  />
                  {errs.telefono && <FieldError>{errs.telefono}</FieldError>}
                </TextField>
              )}

              {tipoOperacion === 'PAGO_SERVICIO' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <TextField isRequired fullWidth isInvalid={Boolean(errs.referencia)} variant="secondary">
                    <Label>{item.product.etiquetaReferencia || 'Referencia o número de recibo'}</Label>
                    <Input
                      placeholder="Ingresa la referencia del recibo"
                      className="w-full"
                      value={item.referencia}
                      onChange={(e) => {
                        updateItemFields(item.product.idProducto, { referencia: e.target.value });
                        clearFieldError('referencia');
                      }}
                    />
                    {errs.referencia && <FieldError>{errs.referencia}</FieldError>}
                  </TextField>

                  <TextField fullWidth isInvalid={Boolean(errs.telefono)} variant="secondary">
                    <Label>Teléfono de contacto (opcional)</Label>
                    <Input
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10 dígitos"
                      className="w-full"
                      value={item.telefono}
                      onChange={(e) => {
                        updateItemFields(item.product.idProducto, {
                          telefono: e.target.value.replace(/\D/g, '').slice(0, 10),
                        });
                        clearFieldError('telefono');
                      }}
                    />
                    {errs.telefono && <FieldError>{errs.telefono}</FieldError>}
                  </TextField>

                  {item.product.imagenAyudaUrl && (
                    <details className="sm:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3 text-xs">
                      <summary className="cursor-pointer font-semibold text-[var(--foreground)]">
                        Ver guía visual para localizar la referencia
                      </summary>
                      <div className="mt-2 rounded-lg bg-white p-2">
                        <img
                          src={item.product.imagenAyudaUrl}
                          alt={`Guía de referencia para ${item.product.servicio}`}
                          loading="lazy"
                          onError={(e) => {
                            const wrapper = e.currentTarget.closest('details');
                            if (wrapper) wrapper.style.display = 'none';
                          }}
                          className="max-h-52 w-full rounded object-contain"
                        />
                      </div>
                    </details>
                  )}
                </div>
              )}

              {esVariable && (
                <div className="space-y-1">
                  <TextField isRequired fullWidth isInvalid={Boolean(errs.monto)} variant="secondary">
                    <Label>Monto a pagar por unidad (MXN)</Label>
                    <Input
                      type="number"
                      min={item.product.precio && item.product.precio > 0 ? item.product.precio : 5}
                      max={25000}
                      step="0.01"
                      className="w-full"
                      value={item.montoVariable}
                      onChange={(e) => {
                        updateItemFields(item.product.idProducto, { montoVariable: e.target.value });
                        clearFieldError('monto');
                      }}
                    />
                    {errs.monto && <FieldError>{errs.monto}</FieldError>}
                  </TextField>
                  {item.product.tipoFront === '2' && item.product.precio !== undefined && item.product.precio > 0 && (
                    <p className="text-xs text-[var(--muted)]">
                      Comisión de referencia del proveedor: {formatCurrency(item.product.precio)}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </Card.Content>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Carrito de compras y pagos</h1>
          <p className="text-sm text-[var(--muted)]">
            Administra tus productos, ajusta cantidades, selecciona qué artículos pagar ahora y autoriza con tu Google Authenticator.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onPress={() => navigate('/catalogo')}>
          <ShoppingBag className="h-4 w-4" />
          Seguir agregando
        </Button>
      </div>

      {outcome.type !== 'NONE' && (
        <Alert
          status={
            outcome.type === 'ERROR'
              ? 'danger'
              : outcome.result.totalRechazados === 0 && outcome.result.totalPendientes === 0
                ? 'success'
                : outcome.result.totalExitosos > 0
                  ? 'warning'
                  : 'danger'
          }
        >
          <Alert.Indicator />
          <Alert.Content className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Alert.Title>
                {outcome.type === 'ERROR'
                  ? 'Operación no completada'
                  : `Último pago: ${outcome.result.totalExitosos} exitosa(s), ${outcome.result.totalRechazados} rechazada(s)`}
              </Alert.Title>
              <Alert.Description className="line-clamp-2">
                {outcome.type === 'ERROR'
                  ? outcome.message
                  : `Cobrado: ${formatCurrency(outcome.result.montoCobrado)} · Reembolsado: ${formatCurrency(outcome.result.montoReembolsado)}`}
              </Alert.Description>
            </div>
            <Button type="button" size="sm" variant="outline" onPress={() => setOutcomeModalOpen(true)}>
              Ver detalle
            </Button>
          </Alert.Content>
        </Alert>
      )}

      {items.length === 0 ? (
        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <Card.Content className="p-8">
            <EmptyState
              icon={<ShoppingCart className="h-6 w-6" />}
              title="Tu carrito está vacío"
              description="Explora recargas, tarjetas de regalo o pago de servicios y agrégalos para comprarlos uno por uno o juntos."
              action={
                <Link to="/catalogo">
                  <Button variant="primary">Explorar catálogo de productos</Button>
                </Link>
              }
            />
          </Card.Content>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Card className="border border-[var(--border)] bg-[var(--surface)]">
              <Card.Content className="flex flex-row flex-wrap items-center justify-between gap-3 px-4 py-3">
                <Checkbox
                  isSelected={allSelected}
                  isIndeterminate={selectedItems.length > 0 && selectedItems.length < items.length}
                  onChange={(checked) => toggleSelectAll(checked)}
                >
                  <Checkbox.Content>
                    <Checkbox.Control>
                      <Checkbox.Indicator />
                    </Checkbox.Control>
                    <Label className="cursor-pointer font-semibold">
                      Seleccionar todos ({selectedItems.length} de {items.length} productos)
                    </Label>
                  </Checkbox.Content>
                </Checkbox>

                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onPress={() => clearCart()}
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  Vaciar carrito
                </Button>
              </Card.Content>
            </Card>

            <div className="space-y-4">{items.map(renderCartItemCard)}</div>
          </div>

          <Card className="h-fit border border-[var(--border)] bg-[var(--surface)]">
            <Card.Header>
              <Card.Title className="text-base">Resumen de compra</Card.Title>
            </Card.Header>
            <Card.Content className="space-y-4 text-sm">
              <Select
                isRequired
                fullWidth
                placeholder="Selecciona una cuenta activa"
                variant="secondary"
                isInvalid={Boolean(accountError)}
                selectedKey={selectedAccount || null}
                onSelectionChange={(k) => {
                  setSelectedAccount(k ? String(k) : '');
                  setAccountError(null);
                }}
              >
                <Label>Cuenta origen del pago</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {cuentas.map((c) => (
                      <ListBox.Item key={c.numeroCuenta} id={c.numeroCuenta} textValue={c.numeroCuenta}>
                        <div className="flex w-full items-center justify-between gap-4">
                          <span className="font-mono font-semibold">{c.numeroCuenta}</span>
                          <span className="text-xs font-medium">{formatCurrency(c.saldo)}</span>
                        </div>
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
                {accountError && <FieldError>{accountError}</FieldError>}
              </Select>

              {saldoInsuficiente && (
                <Alert status="warning">
                  <Alert.Indicator />
                  <Alert.Content>
                    <Alert.Description>
                      Saldo insuficiente para los productos seleccionados.{' '}
                      <Link to="/cuentas" className="font-semibold underline">
                        Ingresar saldo aquí
                      </Link>
                      .
                    </Alert.Description>
                  </Alert.Content>
                </Alert>
              )}

              <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3.5">
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">Productos seleccionados</span>
                  <span className="font-semibold">{selectedItems.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">Total de unidades</span>
                  <span className="font-semibold">{selectedUnitsCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">Saldo disponible</span>
                  <span>{formatCurrency(cuentaObj?.saldo)}</span>
                </div>
                <div className="flex justify-between border-t border-[var(--border)] pt-2.5 text-base font-bold">
                  <span>Total a pagar</span>
                  <span className="text-[#2B2D31] dark:text-[#FFC93C]">{formatCurrency(selectedTotal)}</span>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
                <div className="flex flex-col items-center gap-2 text-center">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2B2D31] dark:text-[#FFC93C]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Google Authenticator (6 dígitos)</span>
                  </div>
                  <p className="text-[11px] text-[var(--muted)]">
                    Ingresa el código vigente generado en tu aplicación Authenticator para autorizar el pago.
                  </p>
                  <OtpCodeInput
                    value={pin}
                    isInvalid={Boolean(pinError)}
                    onChange={(val) => {
                      setPin(val);
                      setPinError(null);
                    }}
                  />
                  {pinError && <p className="text-xs text-red-500">{pinError}</p>}
                </div>

                <Button
                  type="button"
                  variant="primary"
                  fullWidth
                  isDisabled={submitting || cuentas.length === 0 || selectedItems.length === 0 || saldoInsuficiente || pin.length !== 6}
                  onPress={handleOpenConfirm}
                >
                  {submitting ? 'Procesando pago...' : `Autorizar y pagar (${formatCurrency(selectedTotal)})`}
                </Button>
              </div>
            </Card.Content>
          </Card>
        </div>
      )}

      <Modal isOpen={outcomeModalOpen && outcome.type !== 'NONE'} onOpenChange={setOutcomeModalOpen}>
        <Modal.Backdrop>
          <Modal.Container size={outcome.type === 'RESULT' && outcome.result.totalSolicitados > 1 ? 'lg' : 'md'} scroll="inside" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading className="flex items-center gap-2.5">
                  {outcome.type === 'ERROR' && (
                    <>
                      <ShieldAlert className="h-5 w-5 text-red-500" />
                      <span>Transacción rechazada</span>
                    </>
                  )}
                  {outcome.type === 'RESULT' && outcome.result.totalRechazados === 0 && outcome.result.totalPendientes === 0 && (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      <span>Transacción aprobada</span>
                    </>
                  )}
                  {outcome.type === 'RESULT' && outcome.result.totalExitosos === 0 && outcome.result.totalRechazados > 0 && (
                    <>
                      <ShieldAlert className="h-5 w-5 text-red-500" />
                      <span>Transacción rechazada</span>
                    </>
                  )}
                  {outcome.type === 'RESULT' && outcome.result.totalExitosos === 0 && outcome.result.totalPendientes > 0 && outcome.result.totalRechazados === 0 && (
                    <>
                      <AlertTriangle className="h-5 w-5 text-amber-500" />
                      <span>Operación pendiente</span>
                    </>
                  )}
                  {outcome.type === 'RESULT' && outcome.result.totalExitosos > 0 && (outcome.result.totalRechazados > 0 || outcome.result.totalPendientes > 0) && (
                    <>
                      <RefreshCw className="h-5 w-5 text-[#FFC93C]" />
                      <span>Resultado de tu compra</span>
                    </>
                  )}
                </Modal.Heading>
              </Modal.Header>

              <Modal.Body className="space-y-4">
                {outcome.type === 'ERROR' && (
                  <Alert status="danger">
                    <Alert.Indicator />
                    <Alert.Content>
                      <Alert.Title>No se pudo completar la operación</Alert.Title>
                      <Alert.Description>{outcome.message}</Alert.Description>
                    </Alert.Content>
                  </Alert>
                )}

                {outcome.type === 'RESULT' && outcome.result.totalSolicitados === 1 && (() => {
                  const unico = outcome.result.resultados[0];
                  if (unico.estado === 'EXITOSA') {
                    return (
                      <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm sm:grid-cols-2">
                        <div>
                          <span className="block text-xs text-[var(--muted)]">Producto</span>
                          <strong className="text-xs">{unico.nombreProducto}</strong>
                        </div>
                        <div>
                          <span className="block text-xs text-[var(--muted)]">Autorización</span>
                          <strong>{unico.numAutorizacion || 'N/A'}</strong>
                        </div>
                        <div>
                          <span className="block text-xs text-[var(--muted)]">Folio (UPC)</span>
                          <strong className="font-mono text-xs">{unico.upc}</strong>
                        </div>
                        <div>
                          <span className="block text-xs text-[var(--muted)]">Monto</span>
                          <strong>{formatCurrency(unico.monto)}</strong>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="block text-xs text-[var(--muted)]">Saldo disponible</span>
                          <strong>{formatCurrency(outcome.result.nuevoSaldoCuenta)}</strong>
                        </div>
                        {unico.pinGiftCard && (
                          <div className="sm:col-span-2 rounded-lg bg-[#FFC93C]/25 p-3 font-mono text-xs font-bold">
                            PIN de Canje: {unico.pinGiftCard}
                          </div>
                        )}
                      </div>
                    );
                  }
                  if (unico.estado === 'RECHAZADA') {
                    return (
                      <div className="space-y-3">
                        <Alert status="danger">
                          <Alert.Indicator />
                          <Alert.Content>
                            <Alert.Title>No se pudo completar el pago</Alert.Title>
                            <Alert.Description>{unico.mensaje}</Alert.Description>
                          </Alert.Content>
                        </Alert>
                        {unico.reembolsado && (
                          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                            El saldo retenido fue reembolsado íntegramente a tu cuenta.
                          </div>
                        )}
                      </div>
                    );
                  }
                  return (
                    <Alert status="warning">
                      <Alert.Indicator />
                      <Alert.Content>
                        <Alert.Title>En espera de confirmación</Alert.Title>
                        <Alert.Description>{unico.mensaje}</Alert.Description>
                      </Alert.Content>
                    </Alert>
                  );
                })()}

                {outcome.type === 'RESULT' && outcome.result.totalSolicitados > 1 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                        <span className="block text-[var(--muted)]">Exitosas</span>
                        <strong className="text-lg">{outcome.result.totalExitosos}</strong>
                      </div>
                      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3">
                        <span className="block text-[var(--muted)]">Rechazadas</span>
                        <strong className="text-lg">{outcome.result.totalRechazados}</strong>
                      </div>
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3">
                        <span className="block text-[var(--muted)]">Cobrado</span>
                        <strong className="text-sm">{formatCurrency(outcome.result.montoCobrado)}</strong>
                      </div>
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3">
                        <span className="block text-[var(--muted)]">Nuevo saldo</span>
                        <strong className="text-sm">{formatCurrency(outcome.result.nuevoSaldoCuenta)}</strong>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {outcome.result.resultados.map((u, idx) => (
                        <div
                          key={`${u.upc || u.idProducto}-${idx}`}
                          className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold">
                              {u.nombreServicio} · {u.nombreProducto} (#{u.indiceUnidad})
                            </span>
                            <StatusBadge status={u.estado} />
                          </div>
                          <p className="mt-1 text-[var(--muted)]">{u.mensaje}</p>
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-3 font-mono text-[11px] text-[var(--muted)]">
                              <span>Monto: {formatCurrency(u.monto)}</span>
                              {u.upc && <span>UPC: {u.upc}</span>}
                              {u.numAutorizacion && <span>Aut: {u.numAutorizacion}</span>}
                              {u.reembolsado && (
                                <span className="font-sans font-semibold text-emerald-600 dark:text-emerald-400">
                                  Saldo reembolsado
                                </span>
                              )}
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onPress={() => {
                                const receipt = buildBatchItemReceipt(
                                  u,
                                  outcome.result.numeroCuenta,
                                  outcome.result.nuevoSaldoCuenta,
                                  session
                                );
                                const filename = downloadTransactionReceiptPdf(receipt);
                                toast.success('Comprobante descargado', { description: filename });
                              }}
                            >
                              <FileDown className="h-3.5 w-3.5" />
                              PDF
                            </Button>
                          </div>
                          {u.pinGiftCard && (
                            <p className="mt-1.5 rounded bg-[#FFC93C]/20 px-2 py-1 font-mono font-bold">
                              PIN: {u.pinGiftCard}
                            </p>
                          )}
                          {u.leyendaProducto && (
                            <p className="mt-1.5 whitespace-pre-line rounded-lg border border-[#FFC93C]/40 bg-[#FFC93C]/10 px-2.5 py-1.5 text-[11px] text-[var(--foreground)]">
                              <strong className="font-semibold">Leyenda:</strong> {u.leyendaProducto}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Modal.Body>

              <Modal.Footer className="flex flex-wrap gap-2">
                {outcome.type === 'RESULT' && outcome.result.totalSolicitados === 1 && outcome.result.resultados[0] && (
                  <Button
                    type="button"
                    variant="outline"
                    onPress={() => {
                      const receipt = buildBatchItemReceipt(
                        outcome.result.resultados[0],
                        outcome.result.numeroCuenta,
                        outcome.result.nuevoSaldoCuenta,
                        session
                      );
                      const filename = downloadTransactionReceiptPdf(receipt);
                      toast.success('Comprobante descargado', { description: filename });
                    }}
                  >
                    <FileDown className="h-4 w-4" />
                    Descargar PDF
                  </Button>
                )}
                {outcome.type === 'RESULT' && outcome.result.totalExitosos > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    onPress={() => {
                      setOutcomeModalOpen(false);
                      navigate('/historial');
                    }}
                  >
                    Ver historial
                  </Button>
                )}
                <Button type="button" variant="primary" onPress={() => setOutcomeModalOpen(false)}>
                  Entendido
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      <ConfirmDialog
        isOpen={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirmar pago"
        status="warning"
        isLoading={submitting}
        confirmLabel="Autorizar y pagar"
        description={
          <span>
            Se procesarán <strong>{selectedUnitsCount}</strong> unidad(es) por un total de{' '}
            <strong>{formatCurrency(selectedTotal)}</strong> desde la cuenta{' '}
            <strong>{selectedAccount}</strong>. Si algún servicio no se aplica, su importe se reembolsará automáticamente.
          </span>
        }
        onConfirm={handleConfirmPay}
      />
    </div>
  );
}
