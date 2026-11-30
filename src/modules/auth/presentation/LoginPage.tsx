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
import { Check, Copy, KeyRound, Lock, Mail, QrCode, RefreshCw, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';
import { extractApiError } from '@/core/http/apiClient';
import { validateEmail, validateOtp6 } from '@/core/validation/validators';
import { authApi } from '@/modules/auth/data/authApi';
import { AuthShell } from '@/modules/auth/presentation/AuthShell';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { OtpCodeInput } from '@/shared/components/OtpCodeInput';
import { PasswordInput } from '@/shared/components/PasswordInput';
import type { LoginResponseDto } from '@/shared/types/api';

export function LoginPage() {
  const { isAuthenticated, isAdmin, setAuthenticatedSession } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2>(1);
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [codigo2fa, setCodigo2fa] = useState('');
  const [challengeData, setChallengeData] = useState<LoginResponseDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [conflictModalOpen, setConflictModalOpen] = useState(false);
  const [conflictPlatform, setConflictPlatform] = useState<string>('OTRO_DISPOSITIVO');
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [relinkMode, setRelinkMode] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(isAdmin ? '/admin' : '/dashboard', { replace: true });
    }
  }, [isAuthenticated, isAdmin, navigate]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  const handleStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const errors: Record<string, string> = {};
    const emailErr = validateEmail(correo);
    if (emailErr) errors.correo = emailErr;
    if (!password || !password.trim()) errors.password = 'La contraseña es requerida.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      const data = await authApi.login({ correo: correo.trim(), password, plataforma: 'WEB' });
      setChallengeData(data);
      setCodigo2fa('');
      setRelinkMode(false);
      setStep(2);
      if (data.otpAuthUri && !data.totpConfigurado) {
        setQrModalOpen(true);
      }
      toast.info('Verificación 2FA requerida', {
        description: data.totpConfigurado
          ? 'Ingresa tu código de Google Authenticator.'
          : 'Escanea el código QR en Google Authenticator o solicita un código al correo.',
      });
    } catch (err) {
      const info = extractApiError(err);
      setErrorMsg(info.message);
    } finally {
      setLoading(false);
    }
  };

  const submitVerify2fa = async (forzarCierreSesion: boolean) => {
    if (!challengeData?.challengeToken) return;
    const otpErr = validateOtp6(codigo2fa, 'código 2FA');
    if (otpErr) {
      setFieldErrors({ codigo2fa: otpErr });
      return;
    }

    setErrorMsg(null);
    setFieldErrors({});
    setLoading(true);
    try {
      const sessionData = await authApi.verify2fa({
        challengeToken: challengeData.challengeToken,
        codigo2fa: codigo2fa.trim(),
        forzarCierreSesion,
        solicitarRevincularQr: relinkMode && !forzarCierreSesion,
      });

      if (sessionData.requiere2fa && sessionData.otpAuthUri) {
        setChallengeData(sessionData);
        setRelinkMode(false);
        setCodigo2fa('');
        setQrModalOpen(true);
        toast.success('Nuevo código QR generado', {
          description: `Escanéalo en Google Authenticator para ${sessionData.correo} e ingresa el nuevo código de 6 dígitos.`,
        });
        return;
      }

      setAuthenticatedSession(sessionData);
      toast.success('Bienvenido a GestoPago', {
        description: 'Inicio de sesión correcto.',
      });
      navigate(sessionData.rol === 'ADMIN' ? '/admin' : '/dashboard', { replace: true });
    } catch (err) {
      const info = extractApiError(err);
      if (info.status === 409 && info.detalles?.codigoError === 'SESION_ACTIVA_EXISTENTE') {
        setConflictPlatform(String(info.detalles.plataformaActiva || 'OTRO_DISPOSITIVO'));
        setConflictModalOpen(true);
      } else {
        setErrorMsg(info.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRecover2fa = async (forRelink = false) => {
    if (!challengeData?.challengeToken || cooldownSeconds > 0) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await authApi.recover2fa({
        challengeToken: challengeData.challengeToken,
        mostrarQr: !forRelink,
      });
      setChallengeData((prev) => ({
        ...prev,
        ...res,
        otpAuthUri: res.otpAuthUri ?? prev?.otpAuthUri,
        secretManual: res.secretManual ?? prev?.secretManual,
      }));
      if (forRelink) {
        setRelinkMode(true);
        setCodigo2fa('');
      } else if ((res.otpAuthUri || challengeData.otpAuthUri) && !res.totpConfigurado) {
        setQrModalOpen(true);
      }
      setCooldownSeconds(60);
      toast.success(forRelink ? 'Código de revinculación enviado' : 'Código enviado al correo', {
        description: forRelink
          ? `Ingresa el código recibido en ${challengeData.correo} para generar un nuevo QR.`
          : 'Revisa tu bandeja de entrada o usa el QR mostrado.',
      });
    } catch (err) {
      const info = extractApiError(err);
      setErrorMsg(info.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Iniciar sesión"
      subtitle="Acceso protegido con verificación de doble factor"
    >
      <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        <Card.Header>
          <Card.Title className="flex items-center gap-2 text-lg">
            {step === 1 ? <Lock className="h-5 w-5 text-[#FFC93C]" /> : <ShieldCheck className="h-5 w-5 text-[#FFC93C]" />}
            {step === 1 ? 'Paso 1: Credenciales' : 'Paso 2: Verificación 2FA'}
          </Card.Title>
          <Card.Description>
            {step === 1
              ? 'Ingresa el correo y contraseña de tu cuenta GestoPago.'
              : `Autenticando cuenta ${challengeData?.correo || correo}`}
          </Card.Description>
        </Card.Header>

        <Card.Content className="space-y-5">
          {errorMsg && (
            <Alert status="danger">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Description>{errorMsg}</Alert.Description>
              </Alert.Content>
            </Alert>
          )}

          {step === 1 ? (
            <form onSubmit={handleStep1} className="space-y-4">
              <TextField isRequired fullWidth isInvalid={Boolean(fieldErrors.correo)} variant="secondary">
                <Label>Correo electrónico</Label>
                <div className="relative w-full">
                  <Input
                    type="email"
                    value={correo}
                    maxLength={100}
                    autoComplete="email"
                    placeholder="nombre@correo.com"
                    className="w-full pr-10"
                    onChange={(e) => {
                      setCorreo(e.target.value);
                      if (fieldErrors.correo) setFieldErrors((p) => ({ ...p, correo: '' }));
                    }}
                  />
                  <Mail className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                </div>
                {fieldErrors.correo && <FieldError>{fieldErrors.correo}</FieldError>}
              </TextField>

              <TextField isRequired fullWidth isInvalid={Boolean(fieldErrors.password)} variant="secondary">
                <Label>Contraseña</Label>
                <PasswordInput
                  value={password}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  onChange={(val) => {
                    setPassword(val);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                  }}
                />
                {fieldErrors.password && <FieldError>{fieldErrors.password}</FieldError>}
              </TextField>

              <div className="flex items-center justify-between text-xs">
                <Link to="/recuperar-password" className="font-medium text-[var(--foreground)] underline decoration-[#FFC93C] underline-offset-4">
                  ¿Olvidaste tu contraseña?
                </Link>
                <Link to="/reactivar-cuenta" className="text-[var(--muted)] hover:text-[var(--foreground)]">
                  Reactivar cuenta
                </Link>
              </div>

              <Button type="submit" variant="primary" fullWidth isDisabled={loading}>
                {loading ? 'Validando credenciales...' : 'Continuar a verificación 2FA'}
              </Button>
            </form>
          ) : (
            <div className="space-y-5">
              {challengeData?.otpAuthUri && !challengeData.totpConfigurado && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FFC93C]/40 bg-[#FFC93C]/10 px-4 py-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <QrCode className="h-4 w-4 shrink-0 text-[#b38600] dark:text-[#FFC93C]" />
                    <span>Escanea tu código QR para vincular Google Authenticator.</span>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onPress={() => setQrModalOpen(true)}
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Ver código QR
                  </Button>
                </div>
              )}

              {relinkMode && (
                <Alert status="accent">
                  <Alert.Indicator />
                  <Alert.Content>
                    <Alert.Title>Modo revinculación de Google Authenticator</Alert.Title>
                    <Alert.Description>
                      Ingresa el código de 6 dígitos enviado a <strong>{challengeData?.correo || correo}</strong> para generar un nuevo código QR exclusivo de esta cuenta.
                    </Alert.Description>
                  </Alert.Content>
                </Alert>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void submitVerify2fa(false);
                }}
                className="space-y-4"
              >
                <div className="flex flex-col items-center gap-2 text-center">
                  <Label className="text-center">
                    {relinkMode
                      ? 'Código temporal recibido en tu correo (6 dígitos)'
                      : 'Código de 6 dígitos (Google Authenticator o respaldo por correo)'}
                  </Label>
                  <OtpCodeInput
                    value={codigo2fa}
                    isInvalid={Boolean(fieldErrors.codigo2fa)}
                    onChange={(val) => {
                      setCodigo2fa(val);
                      if (fieldErrors.codigo2fa) setFieldErrors({});
                    }}
                  />
                  {fieldErrors.codigo2fa && (
                    <p className="text-xs text-red-500">{fieldErrors.codigo2fa}</p>
                  )}
                </div>

                <Button type="submit" variant="primary" fullWidth isDisabled={loading || codigo2fa.length !== 6}>
                  {loading
                    ? 'Verificando código...'
                    : relinkMode
                      ? 'Validar código y generar nuevo QR'
                      : 'Verificar e iniciar sesión'}
                </Button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onPress={() => {
                    setStep(1);
                    setChallengeData(null);
                    setCodigo2fa('');
                    setQrModalOpen(false);
                    setRelinkMode(false);
                    setFieldErrors({});
                    setErrorMsg(null);
                  }}
                >
                  Cambiar usuario
                </Button>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    isDisabled={loading || cooldownSeconds > 0}
                    onPress={() => void handleRecover2fa(false)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {cooldownSeconds > 0
                      ? `Reenviar en ${cooldownSeconds}s`
                      : 'Código al correo'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    isDisabled={loading || cooldownSeconds > 0}
                    onPress={() => void handleRecover2fa(true)}
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Revincular QR
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card.Content>

        <Card.Footer className="justify-center border-t border-[var(--border)] py-4 text-sm text-[var(--muted)]">
          ¿No tienes cuenta?&nbsp;
          <Link to="/registro" className="inline-flex items-center gap-1 font-semibold text-[var(--foreground)] underline decoration-[#FFC93C] underline-offset-4">
            <KeyRound className="h-3.5 w-3.5" />
            Crear cuenta nueva
          </Link>
        </Card.Footer>
      </Card>

      <Modal
        isOpen={qrModalOpen && Boolean(challengeData?.otpAuthUri)}
        onOpenChange={setQrModalOpen}
      >
        <Modal.Backdrop>
          <Modal.Container size="md" placement="center">
            <Modal.Dialog>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading className="flex items-center gap-2">
                  <QrCode className="h-5 w-5 text-[#FFC93C]" />
                  Vincular Google Authenticator (2FA)
                </Modal.Heading>
              </Modal.Header>
              <Modal.Body className="space-y-4">
                <div className="rounded-xl border border-[#FFC93C]/40 bg-[#FFC93C]/10 px-3 py-2 text-xs">
                  Cuenta: <strong>{challengeData?.correo || correo}</strong>{' '}
                  ({challengeData?.rol === 'ADMIN' ? 'Administrador' : 'Cuenta personal'})
                </div>
                <p className="text-sm text-[var(--muted)]">
                  Escanea este código QR desde Google Authenticator (el emisor distingue automáticamente tu dominio y rol para no sobrescribir tus otras cuentas).
                </p>
                {challengeData?.otpAuthUri && (
                  <div className="flex justify-center">
                    <div className="rounded-2xl border border-[#D9DADC] bg-white p-4 shadow-sm">
                      <QRCodeSVG value={challengeData.otpAuthUri} size={196} />
                    </div>
                  </div>
                )}
                {challengeData?.secretManual && (
                  <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--muted)]">
                        Clave manual de configuración
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onPress={() => {
                          void navigator.clipboard.writeText(challengeData.secretManual || '');
                          setCopiedSecret(true);
                          toast.success('Clave copiada al portapapeles');
                          setTimeout(() => setCopiedSecret(false), 2000);
                        }}
                      >
                        {copiedSecret ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedSecret ? 'Copiada' : 'Copiar clave'}
                      </Button>
                    </div>
                    <code className="block break-all rounded-lg bg-[var(--surface)] px-3 py-2 font-mono text-xs font-semibold">
                      {challengeData.secretManual}
                    </code>
                  </div>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button type="button" variant="primary" fullWidth onPress={() => setQrModalOpen(false)}>
                  Ya lo escaneé, ingresar código
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      <ConfirmDialog
        isOpen={conflictModalOpen}
        onOpenChange={setConflictModalOpen}
        title="Sesión activa detectada"
        status="warning"
        isLoading={loading}
        confirmLabel="Cerrar sesión anterior y entrar"
        cancelLabel="Cancelar"
        description={
          <span>
            Ya tienes una sesión abierta en <strong>{conflictPlatform}</strong>. ¿Deseas cerrar esa sesión anterior para continuar aquí?
          </span>
        }
        onConfirm={async () => {
          setConflictModalOpen(false);
          await submitVerify2fa(true);
        }}
      />
    </AuthShell>
  );
}
