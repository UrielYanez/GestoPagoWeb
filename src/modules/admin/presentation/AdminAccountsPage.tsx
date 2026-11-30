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
import { ArrowDownCircle, Plus, Sliders, Wallet } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '@/core/http/apiClient';
import { ESTATUS_CUENTA_OPTIONS, validateDepositAmount } from '@/core/validation/validators';
import { adminApi } from '@/modules/admin/data/adminApi';
import { EmptyState } from '@/shared/components/EmptyState';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { StatusBadge } from '@/shared/components/StatusBadge';
import type { CuentaResponseDto } from '@/shared/types/api';
import { formatCurrency } from '@/shared/utils/format';

export function AdminAccountsPage() {
  const [accounts, setAccounts] = useState<CuentaResponseDto[]>([]);
  const [numFiltro, setNumFiltro] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newClienteId, setNewClienteId] = useState('');

  const [depositAccount, setDepositAccount] = useState<CuentaResponseDto | null>(null);
  const [depositMonto, setDepositMonto] = useState('500');
  const [depositErr, setDepositErr] = useState<string | null>(null);

  const [adjustAccount, setAdjustAccount] = useState<CuentaResponseDto | null>(null);
  const [adjustSaldo, setAdjustSaldo] = useState('');
  const [adjustEstatus, setAdjustEstatus] = useState('ACTIVA');
  const [submitting, setSubmitting] = useState(false);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await adminApi.searchAccounts({
        numeroCuenta: numFiltro.trim() || undefined,
        page,
        size: 15,
      });
      setAccounts(res.contenido || []);
      setTotalPages(res.totalPaginas || 0);
    } catch (err) {
      const info = extractApiError(err);
      if (info.status === 404) {
        setAccounts([]);
        setTotalPages(0);
      } else {
        setErrorMsg(info.message);
        setAccounts([]);
      }
    } finally {
      setLoading(false);
    }
  }, [numFiltro, page]);

  useEffect(() => {
    const t = setTimeout(() => void loadAccounts(), 200);
    return () => clearTimeout(t);
  }, [loadAccounts]);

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
    setSubmitting(true);
    try {
      await adminApi.depositAccount({
        numeroCuenta: depositAccount.numeroCuenta,
        monto: Number(depositMonto),
        concepto: 'Depósito administrativo',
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
      parsedSaldo = Number(adjustSaldo.trim());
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Administración de Cuentas y Saldos</h1>
          <p className="text-sm text-[var(--muted)]">
            Apertura de cuentas por cliente, depósitos atómicos y control de estatus operativo.
          </p>
        </div>
        <Button variant="primary" onPress={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Crear cuenta para cliente
        </Button>
      </div>

      <TextField variant="secondary" className="max-w-sm">
        <Label>Filtrar por número de cuenta</Label>
        <Input
          value={numFiltro}
          placeholder="10 dígitos..."
          onChange={(e) => {
            setNumFiltro(e.target.value);
            setPage(0);
          }}
        />
      </TextField>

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
        <Card className="border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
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
                      <div className="inline-flex gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          isDisabled={c.estatus !== 'ACTIVA'}
                          onPress={() => {
                            setDepositAccount(c);
                            setDepositMonto('500');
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
                            setAdjustSaldo(String(c.saldo));
                            setAdjustEstatus(c.estatus);
                          }}
                        >
                          <Sliders className="h-3.5 w-3.5" />
                          Ajustar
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
                <Modal.Body>
                  <TextField isRequired isInvalid={Boolean(depositErr)} variant="secondary">
                    <Label>Monto (MXN)</Label>
                    <Input type="number" min={1} max={50000} step="0.01" value={depositMonto} onChange={(e) => setDepositMonto(e.target.value)} />
                    {depositErr && <FieldError>{depositErr}</FieldError>}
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
                    <Input type="number" min={0} step="0.01" value={adjustSaldo} onChange={(e) => setAdjustSaldo(e.target.value)} />
                  </TextField>
                  <Select fullWidth variant="secondary" selectedKey={adjustEstatus} onSelectionChange={(k) => setAdjustEstatus(String(k || 'ACTIVA'))}>
                    <Label>Estatus</Label>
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
                  <Button type="submit" variant="primary" isDisabled={submitting}>Guardar</Button>
                </Modal.Footer>
              </form>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  );
}
