import {
  Alert,
  Button,
  Card,
  FieldError,
  Input,
  Label,
  Modal,
  TextField,
  toast,
} from '@heroui/react';
import { ArrowDownCircle, History, PlusCircle, Wallet } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';
import { extractApiError } from '@/core/http/apiClient';
import { validateDepositAmount } from '@/core/validation/validators';
import { accountsApi } from '@/modules/accounts/data/accountsApi';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { EmptyState } from '@/shared/components/EmptyState';
import { LoadingScreen } from '@/shared/components/LoadingScreen';
import { StatusBadge } from '@/shared/components/StatusBadge';
import type { CuentaResponseDto } from '@/shared/types/api';
import { formatCurrency, formatThousandsInput, parseFormattedNumber } from '@/shared/utils/format';

const QUICK_AMOUNTS = [100, 500, 1000, 5000];

export function AccountsPage() {
  const { refreshSession } = useAuth();
  const [cuentas, setCuentas] = useState<CuentaResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [createConfirmOpen, setCreateConfirmOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const [depositAccount, setDepositAccount] = useState<CuentaResponseDto | null>(null);
  const [monto, setMonto] = useState('500');
  const [concepto, setConcepto] = useState('');
  const [montoError, setMontoError] = useState<string | null>(null);
  const [depositing, setDepositing] = useState(false);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await accountsApi.getMyAccounts();
      setCuentas(list);
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const handleCreateAccount = async () => {
    setCreating(true);
    try {
      const created = await accountsApi.createAccount();
      setCuentas((prev) => [...prev, created]);
      setCreateConfirmOpen(false);
      await refreshSession();
      toast.success('Nueva cuenta abierta', {
        description: `Cuenta ${created.numeroCuenta} creada con éxito.`,
      });
    } catch (err) {
      toast.danger('No se pudo abrir la cuenta', { description: extractApiError(err).message });
    } finally {
      setCreating(false);
    }
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositAccount) return;
    const err = validateDepositAmount(monto);
    if (err) {
      setMontoError(err);
      return;
    }
    if (concepto.trim().length > 120) {
      setMontoError('El concepto no puede exceder 120 caracteres.');
      return;
    }

    setDepositing(true);
    try {
      const updated = await accountsApi.deposit({
        numeroCuenta: depositAccount.numeroCuenta,
        monto: parseFormattedNumber(monto),
        concepto: concepto.trim() || undefined,
      });
      setCuentas((prev) =>
        prev.map((c) => (c.numeroCuenta === updated.numeroCuenta ? updated : c)),
      );
      setDepositAccount(null);
      setConcepto('');
      await refreshSession();
      toast.success('Depósito aplicado', {
        description: `Nuevo saldo en ${updated.numeroCuenta}: ${formatCurrency(updated.saldo)}`,
      });
    } catch (errApi) {
      toast.danger('Error en depósito', { description: extractApiError(errApi).message });
    } finally {
      setDepositing(false);
    }
  };

  if (loading) return <LoadingScreen message="Cargando tus cuentas..." />;

  const saldoTotal = cuentas.reduce((sum, c) => sum + (Number(c.saldo) || 0), 0);
  const activas = cuentas.filter((c) => c.estatus === 'ACTIVA').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Mis cuentas bancarias</h1>
          <p className="text-sm text-[var(--muted)]">
            Administra tus cuentas, abre nuevas líneas (máximo 5 activas) e ingresa saldo en cualquier momento.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/depositos">
            <Button type="button" variant="outline">
              <History className="h-4 w-4" />
              Historial de depósitos
            </Button>
          </Link>
          <Button
            type="button"
            variant="primary"
            isDisabled={activas >= 5}
            onPress={() => setCreateConfirmOpen(true)}
          >
            <PlusCircle className="h-4 w-4" />
            Abrir nueva cuenta ({activas}/5)
          </Button>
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

      <Card className="border border-[var(--border)] bg-[#2B2D31] text-white">
        <Card.Content className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#D9DADC]">
              Saldo total disponible
            </p>
            <p className="mt-1 text-3xl font-extrabold text-[#FFC93C]">
              {formatCurrency(saldoTotal)}
            </p>
          </div>
          <div className="text-right text-xs text-[#D9DADC]">
            <p>Cuentas totales: {cuentas.length}</p>
            <p>Activas: {activas}</p>
          </div>
        </Card.Content>
      </Card>

      {cuentas.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-6 w-6" />}
          title="No tienes cuentas registradas"
          description="Abre tu primera cuenta para comenzar a ingresar saldo y pagar servicios."
          action={
            <Button variant="primary" onPress={() => setCreateConfirmOpen(true)}>
              Abrir cuenta ahora
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {cuentas.map((cuenta) => (
            <Card key={cuenta.id} className="border border-[var(--border)] bg-[var(--surface)]">
              <Card.Header className="flex flex-row items-center justify-between gap-2">
                <div>
                  <Card.Title className="font-mono text-base font-bold">
                    {cuenta.numeroCuenta}
                  </Card.Title>
                  <Card.Description>{cuenta.nombreCliente || 'Titular'}</Card.Description>
                </div>
                <StatusBadge status={cuenta.estatus} />
              </Card.Header>
              <Card.Content className="space-y-4">
                <div>
                  <p className="text-xs text-[var(--muted)]">Saldo disponible</p>
                  <p className="text-2xl font-bold text-[var(--foreground)]">
                    {formatCurrency(cuenta.saldo)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  fullWidth
                  isDisabled={cuenta.estatus !== 'ACTIVA'}
                  onPress={() => {
                    setDepositAccount(cuenta);
                    setMonto('500');
                    setConcepto('');
                    setMontoError(null);
                  }}
                >
                  <ArrowDownCircle className="h-4 w-4" />
                  Ingresar saldo
                </Button>
              </Card.Content>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={createConfirmOpen}
        onOpenChange={setCreateConfirmOpen}
        title="Abrir nueva cuenta bancaria"
        status="accent"
        isLoading={creating}
        confirmLabel="Sí, abrir cuenta"
        description="Se generará un nuevo número de cuenta de 10 dígitos con estatus ACTIVA y saldo inicial $0.00 MXN."
        onConfirm={handleCreateAccount}
      />

      <Modal
        isOpen={depositAccount !== null}
        onOpenChange={(open) => {
          if (!open) setDepositAccount(null);
        }}
      >
        <Modal.Backdrop isDismissable={!depositing}>
          <Modal.Container size="md" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>Ingresar saldo a cuenta {depositAccount?.numeroCuenta}</Modal.Heading>
              </Modal.Header>
              <form onSubmit={handleDepositSubmit}>
                <Modal.Body className="space-y-4">
                  <div className="rounded-xl bg-[var(--surface-secondary)] p-3 text-sm">
                    Saldo actual: <strong>{formatCurrency(depositAccount?.saldo)}</strong>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {QUICK_AMOUNTS.map((val) => (
                      <Button
                        key={val}
                        type="button"
                        size="sm"
                        variant={parseFormattedNumber(monto) === val ? 'primary' : 'outline'}
                        onPress={() => {
                          setMonto(formatThousandsInput(String(val)));
                          setMontoError(null);
                        }}
                      >
                        +${val.toLocaleString('es-MX')}
                      </Button>
                    ))}
                  </div>

                  <TextField isRequired isInvalid={Boolean(montoError)} variant="secondary">
                    <Label>Monto a depositar (MXN)</Label>
                    <Input
                      type="text"
                      inputMode="decimal"
                      placeholder="Ej. 1,500.00"
                      value={monto}
                      onChange={(e) => {
                        const formatted = formatThousandsInput(e.target.value);
                        setMonto(formatted);
                        setMontoError(validateDepositAmount(formatted));
                      }}
                    />
                    {montoError && <FieldError>{montoError}</FieldError>}
                  </TextField>

                  <TextField variant="secondary">
                    <Label>Concepto (opcional, máx. 120 caracteres)</Label>
                    <Input
                      maxLength={120}
                      placeholder="Ej. Fondeo para recargas y servicios"
                      value={concepto}
                      onChange={(e) => setConcepto(e.target.value)}
                    />
                  </TextField>
                </Modal.Body>
                <Modal.Footer>
                  <Button
                    type="button"
                    variant="outline"
                    isDisabled={depositing}
                    onPress={() => setDepositAccount(null)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" variant="primary" isDisabled={depositing}>
                    {depositing ? 'Depositando...' : 'Confirmar depósito'}
                  </Button>
                </Modal.Footer>
              </form>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  );
}
