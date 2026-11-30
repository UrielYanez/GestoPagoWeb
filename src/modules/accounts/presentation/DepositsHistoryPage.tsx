import {
  Alert,
  Button,
  Card,
  Input,
  Label,
  ListBox,
  Modal,
  Select,
  TextField,
  toast,
} from '@heroui/react';
import { ArrowDownCircle, Check, Copy, Download, Eye, FileDown, Search, SlidersHorizontal, Wallet } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';
import { extractApiError } from '@/core/http/apiClient';
import { accountsApi } from '@/modules/accounts/data/accountsApi';
import { EmptyState } from '@/shared/components/EmptyState';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import type { CuentaResponseDto, DepositoCuentaResponseDto } from '@/shared/types/api';
import {
  formatCurrency,
  formatDateTime,
  formatThousandsInput,
  parseFormattedNumber,
} from '@/shared/utils/format';
import { downloadDepositReceiptPdf } from '@/shared/utils/receiptPdf';

export function DepositsHistoryPage() {
  const { session } = useAuth();
  const [cuentas, setCuentas] = useState<CuentaResponseDto[]>([]);
  const [selectedAccount, setSelectedAccount] = useState('ALL');
  const [busqueda, setBusqueda] = useState('');
  const [montoMin, setMontoMin] = useState('');
  const [montoMax, setMontoMax] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [ordenarPor, setOrdenarPor] = useState<'FECHA_DESC' | 'FECHA_ASC' | 'MONTO_DESC' | 'MONTO_ASC'>('FECHA_DESC');
  const [page, setPage] = useState(0);

  const [items, setItems] = useState<DepositoCuentaResponseDto[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalDepositado, setTotalDepositado] = useState(0);
  const [totalOperaciones, setTotalOperaciones] = useState(0);
  const [promedioDeposito, setPromedioDeposito] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedDep, setSelectedDep] = useState<DepositoCuentaResponseDto | null>(null);
  const [copiedFolio, setCopiedFolio] = useState(false);

  useEffect(() => {
    accountsApi
      .getMyAccounts()
      .then(setCuentas)
      .catch(() => {});
  }, []);

  const parsedMin = parseFormattedNumber(montoMin);
  const parsedMax = parseFormattedNumber(montoMax);
  const amountRangeError =
    montoMin.trim() && montoMax.trim() && Number.isFinite(parsedMin) && Number.isFinite(parsedMax) && parsedMin > parsedMax
      ? 'El monto mínimo no puede ser mayor al máximo.'
      : null;
  const dateRangeError =
    fechaInicio && fechaFin && fechaInicio > fechaFin
      ? 'La fecha inicial no puede ser posterior a la fecha final.'
      : null;

  const loadDeposits = useCallback(async () => {
    if (amountRangeError || dateRangeError) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await accountsApi.getDepositHistory({
        numeroCuenta: selectedAccount !== 'ALL' ? selectedAccount : undefined,
        montoMin: montoMin.trim() && Number.isFinite(parsedMin) ? parsedMin : undefined,
        montoMax: montoMax.trim() && Number.isFinite(parsedMax) ? parsedMax : undefined,
        fechaInicio: fechaInicio || undefined,
        fechaFin: fechaFin || undefined,
        busqueda: busqueda.trim() || undefined,
        ordenarPor,
        page,
        size: 10,
      });
      setItems(res.pagina?.contenido || []);
      setTotalPages(res.pagina?.totalPaginas || 0);
      setTotalDepositado(Number(res.totalDepositado) || 0);
      setTotalOperaciones(res.totalOperaciones || 0);
      setPromedioDeposito(Number(res.promedioDeposito) || 0);
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [
    selectedAccount,
    montoMin,
    montoMax,
    parsedMin,
    parsedMax,
    fechaInicio,
    fechaFin,
    busqueda,
    ordenarPor,
    page,
    amountRangeError,
    dateRangeError,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadDeposits();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadDeposits]);

  const resetFilters = () => {
    setSelectedAccount('ALL');
    setBusqueda('');
    setMontoMin('');
    setMontoMax('');
    setFechaInicio('');
    setFechaFin('');
    setOrdenarPor('FECHA_DESC');
    setPage(0);
  };

  const enrichDeposit = (dep: DepositoCuentaResponseDto): DepositoCuentaResponseDto => ({
    ...dep,
    nombreTitular: dep.nombreTitular || session?.nombreCliente,
    correoTitular: dep.correoTitular || session?.correo,
  });

  const handleDownloadPdf = (dep: DepositoCuentaResponseDto) => {
    const filename = downloadDepositReceiptPdf(enrichDeposit(dep));
    toast.success('Comprobante descargado', { description: filename });
  };

  const handleCopyFolio = async (folio: string) => {
    try {
      await navigator.clipboard.writeText(folio);
      setCopiedFolio(true);
      toast.success('Folio copiado al portapapeles');
      setTimeout(() => setCopiedFolio(false), 1800);
    } catch {
      toast.warning('No se pudo copiar automáticamente');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Historial de depósitos</h1>
          <p className="text-sm text-[var(--muted)]">
            Consulta todos los ingresos de saldo a tus cuentas y descarga sus comprobantes en PDF.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/cuentas">
            <Button type="button" variant="primary" size="sm">
              <ArrowDownCircle className="h-4 w-4" />
              Ingresar saldo
            </Button>
          </Link>
          <Button type="button" variant="outline" size="sm" onPress={resetFilters}>
            <SlidersHorizontal className="h-4 w-4" />
            Limpiar filtros
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border border-[var(--border)] bg-[#2B2D31] text-white">
          <Card.Content className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D9DADC]">Total depositado</p>
            <p className="mt-1 text-2xl font-extrabold text-[#FFC93C]">{formatCurrency(totalDepositado)}</p>
          </Card.Content>
        </Card>
        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <Card.Content className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Depósitos registrados</p>
            <p className="mt-1 text-2xl font-extrabold">{totalOperaciones}</p>
          </Card.Content>
        </Card>
        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <Card.Content className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Promedio por depósito</p>
            <p className="mt-1 text-2xl font-extrabold">{formatCurrency(promedioDeposito)}</p>
          </Card.Content>
        </Card>
      </div>

      <Card className="border border-[var(--border)] bg-[var(--surface)]">
        <Card.Content className="space-y-4 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Select
              fullWidth
              variant="secondary"
              selectedKey={selectedAccount}
              onSelectionChange={(k) => {
                setSelectedAccount(String(k || 'ALL'));
                setPage(0);
              }}
            >
              <Label>Cuenta</Label>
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

            <TextField fullWidth variant="secondary">
              <Label>Buscar por folio o concepto</Label>
              <div className="relative w-full">
                <Input
                  value={busqueda}
                  placeholder="Ej. DEP- o Fondeo..."
                  className="w-full pr-10"
                  onChange={(e) => {
                    setBusqueda(e.target.value);
                    setPage(0);
                  }}
                />
                <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              </div>
            </TextField>

            <Select
              fullWidth
              variant="secondary"
              selectedKey={ordenarPor}
              onSelectionChange={(k) => {
                setOrdenarPor((String(k || 'FECHA_DESC') as typeof ordenarPor));
                setPage(0);
              }}
            >
              <Label>Ordenar por</Label>
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="FECHA_DESC" textValue="Más recientes">
                    Más recientes
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                  <ListBox.Item id="FECHA_ASC" textValue="Más antiguos">
                    Más antiguos
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                  <ListBox.Item id="MONTO_DESC" textValue="Mayor monto">
                    Mayor monto
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                  <ListBox.Item id="MONTO_ASC" textValue="Menor monto">
                    Menor monto
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                </ListBox>
              </Select.Popover>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <TextField variant="secondary">
              <Label>Monto mínimo (MXN)</Label>
              <Input
                type="text"
                inputMode="decimal"
                placeholder="Ej. 100.00"
                value={montoMin}
                onChange={(e) => {
                  setMontoMin(formatThousandsInput(e.target.value));
                  setPage(0);
                }}
              />
            </TextField>

            <TextField variant="secondary">
              <Label>Monto máximo (MXN)</Label>
              <Input
                type="text"
                inputMode="decimal"
                placeholder="Ej. 50,000.00"
                value={montoMax}
                onChange={(e) => {
                  setMontoMax(formatThousandsInput(e.target.value));
                  setPage(0);
                }}
              />
            </TextField>

            <TextField variant="secondary">
              <Label>Fecha desde</Label>
              <Input
                type="date"
                value={fechaInicio}
                onChange={(e) => {
                  setFechaInicio(e.target.value);
                  setPage(0);
                }}
              />
            </TextField>

            <TextField variant="secondary">
              <Label>Fecha hasta</Label>
              <Input
                type="date"
                value={fechaFin}
                onChange={(e) => {
                  setFechaFin(e.target.value);
                  setPage(0);
                }}
              />
            </TextField>
          </div>

          {(amountRangeError || dateRangeError) && (
            <Alert status="warning">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Description>{amountRangeError || dateRangeError}</Alert.Description>
              </Alert.Content>
            </Alert>
          )}
        </Card.Content>
      </Card>

      {errorMsg && (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{errorMsg}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      {loading ? (
        <LoadingScreen message="Cargando depósitos..." />
      ) : items.length === 0 ? (
        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <Card.Content className="p-6">
            <EmptyState
              icon={<Wallet className="h-6 w-6" />}
              title="Sin depósitos registrados"
              description="No se encontraron abonos con los filtros actuales."
              action={
                <Link to="/cuentas">
                  <Button variant="primary">Ingresar saldo ahora</Button>
                </Link>
              }
            />
          </Card.Content>
        </Card>
      ) : (
        <Card className="overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-secondary)] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Folio y Concepto</th>
                  <th className="px-4 py-3">Cuenta</th>
                  <th className="px-4 py-3">Saldo Anterior → Nuevo</th>
                  <th className="px-4 py-3">Monto</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {items.map((dep) => (
                  <tr key={dep.id} className="hover:bg-[var(--surface-secondary)]/50">
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-[var(--muted)]">
                      {formatDateTime(dep.fechaDeposito)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{dep.concepto || 'Depósito de saldo'}</p>
                      <p className="font-mono text-xs text-[var(--muted)]">{dep.folio}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{dep.numeroCuenta}</td>
                    <td className="px-4 py-3 text-xs text-[var(--muted)]">
                      {formatCurrency(dep.saldoAnterior)} →{' '}
                      <strong className="text-[var(--foreground)]">{formatCurrency(dep.saldoNuevo)}</strong>
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-600 dark:text-emerald-400">
                      +{formatCurrency(dep.monto)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          isIconOnly
                          aria-label="Descargar comprobante PDF"
                          onPress={() => handleDownloadPdf(dep)}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onPress={() => setSelectedDep(enrichDeposit(dep))}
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

      <Modal
        isOpen={selectedDep !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedDep(null);
        }}
      >
        <Modal.Backdrop>
          <Modal.Container size="md" scroll="inside" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>Detalle de depósito</Modal.Heading>
              </Modal.Header>
              {selectedDep && (
                <Modal.Body className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
                    <div>
                      <p className="text-xs font-semibold uppercase text-[var(--muted)]">Abono aplicado</p>
                      <p className="font-mono text-sm font-bold">{selectedDep.numeroCuenta}</p>
                      <p className="text-xs text-[var(--muted)]">{formatDateTime(selectedDep.fechaDeposito)}</p>
                    </div>
                    <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                      +{formatCurrency(selectedDep.monto)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4 text-sm sm:grid-cols-2">
                    <div className="flex items-start justify-between gap-2 sm:col-span-2">
                      <div>
                        <span className="block text-xs text-[var(--muted)]">Folio</span>
                        <strong className="font-mono text-xs">{selectedDep.folio}</strong>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        isIconOnly
                        aria-label="Copiar folio"
                        onPress={() => void handleCopyFolio(selectedDep.folio)}
                      >
                        {copiedFolio ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      </Button>
                    </div>
                    <div>
                      <span className="block text-xs text-[var(--muted)]">Saldo anterior</span>
                      <strong>{formatCurrency(selectedDep.saldoAnterior)}</strong>
                    </div>
                    <div>
                      <span className="block text-xs text-[var(--muted)]">Saldo posterior</span>
                      <strong>{formatCurrency(selectedDep.saldoNuevo)}</strong>
                    </div>
                    <div>
                      <span className="block text-xs text-[var(--muted)]">Concepto</span>
                      <strong>{selectedDep.concepto || 'Depósito de saldo'}</strong>
                    </div>
                    <div>
                      <span className="block text-xs text-[var(--muted)]">Origen</span>
                      <strong>
                        {selectedDep.origen === 'DEPOSITO_ADMIN' ? 'Abono administrativo' : 'Depósito directo'}
                      </strong>
                    </div>
                    {selectedDep.realizadoPor && (
                      <div className="sm:col-span-2">
                        <span className="block text-xs text-[var(--muted)]">Realizado por</span>
                        <strong className="text-xs break-all">{selectedDep.realizadoPor}</strong>
                      </div>
                    )}
                  </div>
                </Modal.Body>
              )}
              <Modal.Footer className="flex flex-wrap gap-2">
                {selectedDep && (
                  <Button type="button" variant="outline" onPress={() => handleDownloadPdf(selectedDep)}>
                    <FileDown className="h-4 w-4" />
                    Descargar PDF
                  </Button>
                )}
                <Button type="button" variant="primary" onPress={() => setSelectedDep(null)}>
                  Cerrar
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  );
}
