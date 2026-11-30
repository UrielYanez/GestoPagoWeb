import { Alert, Button, Card, Label, Modal, TextField, toast } from '@heroui/react';
import { Check, Copy, QrCode, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import { useAuth } from '@/core/auth/AuthContext';
import { extractApiError } from '@/core/http/apiClient';
import { validateOtp6 } from '@/core/validation/validators';
import { authApi } from '@/modules/auth/data/authApi';
import { OtpCodeInput } from '@/shared/components/OtpCodeInput';
import { PasswordInput } from '@/shared/components/PasswordInput';
import type { LoginResponseDto } from '@/shared/types/api';

export function TwoFactorSetupCard() {
  const { session } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [step, setStep] = useState<'password' | 'qr'>('password');
  const [password, setPassword] = useState('');
  const [codigo2fa, setCodigo2fa] = useState('');
  const [setupData, setSetupData] = useState<LoginResponseDto | null>(null);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const openModal = () => {
    setStep('password');
    setPassword('');
    setCodigo2fa('');
    setSetupData(null);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setErrorMsg('Ingresa tu contraseña actual.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await authApi.iniciarVinculacion2fa(password);
      setSetupData(res);
      setStep('qr');
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    const otpErr = validateOtp6(codigo2fa, 'código de Authenticator');
    if (otpErr) {
      setErrorMsg(otpErr);
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await authApi.confirmarVinculacion2fa(codigo2fa.trim());
      setModalOpen(false);
      toast.success('Google Authenticator vinculado', {
        description: `Tu cuenta ${session?.correo || ''} quedó sincronizada correctamente.`,
      });
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        <Card.Header className="flex flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#FFC93C]" />
            <div>
              <Card.Title className="text-base">Google Authenticator (2FA)</Card.Title>
              <p className="text-xs text-[var(--muted)]">
                Vincula o regenera el código QR exclusivo para {session?.correo} (identificador diferenciado por dominio y rol).
              </p>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onPress={openModal}>
            <QrCode className="h-4 w-4" />
            Vincular / Regenerar QR
          </Button>
        </Card.Header>
      </Card>

      <Modal isOpen={modalOpen} onOpenChange={setModalOpen}>
        <Modal.Backdrop>
          <Modal.Container size="md" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading className="flex items-center gap-2">
                  <QrCode className="h-5 w-5 text-[#FFC93C]" />
                  {step === 'password' ? 'Confirmar identidad' : 'Escanea tu nuevo código QR'}
                </Modal.Heading>
              </Modal.Header>
              <Modal.Body className="space-y-4">
                {errorMsg && (
                  <Alert status="danger">
                    <Alert.Indicator />
                    <Alert.Content>
                      <Alert.Description>{errorMsg}</Alert.Description>
                    </Alert.Content>
                  </Alert>
                )}

                {step === 'password' ? (
                  <form id="twofa-start-form" onSubmit={handleStart} className="space-y-3">
                    <p className="text-xs text-[var(--muted)]">
                      Por seguridad, confirma tu contraseña actual para generar un nuevo secreto TOTP para{' '}
                      <strong>{session?.correo}</strong>. Al confirmar el nuevo código, el QR anterior dejará de ser válido.
                    </p>
                    <TextField isRequired fullWidth variant="secondary">
                      <Label>Contraseña actual</Label>
                      <PasswordInput value={password} placeholder="••••••••" onChange={setPassword} />
                    </TextField>
                  </form>
                ) : (
                  <form id="twofa-confirm-form" onSubmit={handleConfirm} className="space-y-4">
                    <div className="rounded-xl border border-[#FFC93C]/40 bg-[#FFC93C]/10 px-3 py-2 text-xs">
                      Cuenta a vincular: <strong>{setupData?.correo || session?.correo}</strong>{' '}
                      ({session?.rol === 'ADMIN' ? 'Administrador' : 'Cuenta personal'})
                    </div>
                    {setupData?.otpAuthUri && (
                      <div className="flex justify-center">
                        <div className="rounded-2xl border border-[#D9DADC] bg-white p-3">
                          <QRCodeSVG value={setupData.otpAuthUri} size={184} />
                        </div>
                      </div>
                    )}
                    {setupData?.secretManual && (
                      <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[var(--muted)]">Clave manual</span>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onPress={() => {
                              void navigator.clipboard.writeText(setupData.secretManual || '');
                              setCopied(true);
                              setTimeout(() => setCopied(false), 1800);
                            }}
                          >
                            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                            {copied ? 'Copiada' : 'Copiar'}
                          </Button>
                        </div>
                        <code className="block break-all rounded-lg bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs font-semibold">
                          {setupData.secretManual}
                        </code>
                      </div>
                    )}
                    <div className="flex flex-col items-center gap-2">
                      <Label className="text-center">Ingresa el código de 6 dígitos generado para confirmar</Label>
                      <OtpCodeInput value={codigo2fa} onChange={setCodigo2fa} />
                    </div>
                  </form>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button type="button" variant="outline" onPress={() => setModalOpen(false)}>
                  Cancelar
                </Button>
                {step === 'password' ? (
                  <Button type="submit" form="twofa-start-form" variant="primary" isDisabled={submitting}>
                    {submitting ? 'Generando QR...' : 'Generar código QR'}
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    form="twofa-confirm-form"
                    variant="primary"
                    isDisabled={submitting || codigo2fa.length !== 6}
                  >
                    {submitting ? 'Confirmando...' : 'Confirmar vinculación'}
                  </Button>
                )}
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </>
  );
}
