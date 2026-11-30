import {
  Alert,
  Button,
  Card,
  FieldError,
  Input,
  Label,
  TextField,
  toast,
} from '@heroui/react';
import { KeyRound } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { extractApiError } from '@/core/http/apiClient';
import { validateEmail, validateOtp6, validatePassword } from '@/core/validation/validators';
import { authApi } from '@/modules/auth/data/authApi';
import { AuthShell } from '@/modules/auth/presentation/AuthShell';
import { OtpCodeInput } from '@/shared/components/OtpCodeInput';
import { PasswordInput } from '@/shared/components/PasswordInput';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [correo, setCorreo] = useState('');
  const [codigo, setCodigo] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const emailErr = validateEmail(correo);
    if (emailErr) {
      setErrors({ correo: emailErr });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      const res = await authApi.requestPasswordRecovery(correo.trim());
      toast.success('Solicitud procesada', { description: res.mensaje });
      setStep(2);
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const nextErrs: Record<string, string> = {};
    const otpErr = validateOtp6(codigo, 'código de verificación');
    const passErr = validatePassword(nuevaPassword);
    if (otpErr) nextErrs.codigo = otpErr;
    if (passErr) nextErrs.nuevaPassword = passErr;
    if (nuevaPassword !== confirmPassword) {
      nextErrs.confirmPassword = 'Las contraseñas no coinciden.';
    }
    setErrors(nextErrs);
    if (Object.keys(nextErrs).length > 0) return;

    setLoading(true);
    try {
      const res = await authApi.resetPassword({
        correo: correo.trim(),
        codigo: codigo.trim(),
        nuevaPassword,
      });
      toast.success('Contraseña actualizada', { description: res.mensaje });
      navigate('/login');
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Recuperar contraseña"
      subtitle="Recibe un código OTP de un solo uso válido por 10 minutos en tu correo"
    >
      <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        <Card.Header>
          <Card.Title className="flex items-center gap-2 text-lg">
            <KeyRound className="h-5 w-5 text-[#FFC93C]" />
            {step === 1 ? 'Paso 1: Solicitar código OTP' : 'Paso 2: Nueva contraseña'}
          </Card.Title>
        </Card.Header>
        <Card.Content className="space-y-4">
          {errorMsg && (
            <Alert status="danger">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Description>{errorMsg}</Alert.Description>
              </Alert.Content>
            </Alert>
          )}

          {step === 1 ? (
            <form onSubmit={handleRequestCode} className="space-y-4">
              <TextField isRequired isInvalid={Boolean(errors.correo)} variant="secondary">
                <Label>Correo electrónico registrado</Label>
                <Input
                  type="email"
                  maxLength={100}
                  value={correo}
                  onChange={(e) => {
                    setCorreo(e.target.value);
                    setErrors({});
                  }}
                />
                {errors.correo && <FieldError>{errors.correo}</FieldError>}
              </TextField>

              <Button type="submit" variant="primary" fullWidth isDisabled={loading}>
                {loading ? 'Enviando código...' : 'Enviar código de recuperación'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              <div className="flex flex-col items-center gap-2 text-center">
                <Label className="text-center">Código recibido en {correo}</Label>
                <OtpCodeInput
                  value={codigo}
                  isInvalid={Boolean(errors.codigo)}
                  onChange={(v) => setCodigo(v)}
                />
                {errors.codigo && <p className="text-xs text-red-500">{errors.codigo}</p>}
              </div>

              <TextField isRequired fullWidth isInvalid={Boolean(errors.nuevaPassword)} variant="secondary">
                <Label>Nueva contraseña</Label>
                <PasswordInput
                  value={nuevaPassword}
                  autoComplete="new-password"
                  onChange={(val) => setNuevaPassword(val)}
                />
                {errors.nuevaPassword && <FieldError>{errors.nuevaPassword}</FieldError>}
              </TextField>

              <TextField isRequired fullWidth isInvalid={Boolean(errors.confirmPassword)} variant="secondary">
                <Label>Confirmar nueva contraseña</Label>
                <PasswordInput
                  value={confirmPassword}
                  autoComplete="new-password"
                  onChange={(val) => setConfirmPassword(val)}
                />
                {errors.confirmPassword && <FieldError>{errors.confirmPassword}</FieldError>}
              </TextField>

              <div className="flex gap-2">
                <Button type="button" variant="outline" onPress={() => setStep(1)}>
                  Volver
                </Button>
                <Button type="submit" variant="primary" fullWidth isDisabled={loading}>
                  {loading ? 'Actualizando...' : 'Restablecer contraseña'}
                </Button>
              </div>
            </form>
          )}
        </Card.Content>
        <Card.Footer className="justify-center border-t border-[var(--border)] py-4 text-sm">
          <Link to="/login" className="font-medium underline decoration-[#FFC93C] underline-offset-4">
            Volver a iniciar sesión
          </Link>
        </Card.Footer>
      </Card>
    </AuthShell>
  );
}
