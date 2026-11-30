import { Alert, Button, Card, FieldError, Input, Label, TextField, toast } from '@heroui/react';
import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { extractApiError } from '@/core/http/apiClient';
import {
  validateBirthDateAdult,
  validateCurp,
  validateEmail,
  validateRfc,
} from '@/core/validation/validators';
import { authApi } from '@/modules/auth/data/authApi';
import { AuthShell } from '@/modules/auth/presentation/AuthShell';

export function ReactivateAccountPage() {
  const navigate = useNavigate();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [curp, setCurp] = useState('');
  const [rfc, setRfc] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const next: Record<string, string> = {};
    const eMail = validateEmail(correo);
    const eCurp = validateCurp(curp);
    const eRfc = validateRfc(rfc);
    const eBirth = validateBirthDateAdult(fechaNacimiento);
    if (eMail) next.correo = eMail;
    if (!password || !password.trim()) next.password = 'La contraseña es requerida.';
    if (eCurp) next.curp = eCurp;
    if (eRfc) next.rfc = eRfc;
    if (eBirth) next.fechaNacimiento = eBirth;
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      const res = await authApi.reactivateAccount({
        correo: correo.trim(),
        password,
        curp: curp.trim().toUpperCase(),
        rfc: rfc.trim().toUpperCase(),
        fechaNacimiento,
      });
      toast.success('Cuenta reactivada', { description: res.mensaje });
      navigate('/login');
    } catch (err) {
      setServerError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reactivar cuenta"
      subtitle="Valida tus datos de titularidad para reactivar tu perfil y tus cuentas bancarias"
    >
      <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        <Card.Header>
          <Card.Title className="flex items-center gap-2 text-lg">
            <RotateCcw className="h-5 w-5 text-[#FFC93C]" />
            Reactivación segura
          </Card.Title>
        </Card.Header>
        <Card.Content className="space-y-4">
          {serverError && (
            <Alert status="danger">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Description>{serverError}</Alert.Description>
              </Alert.Content>
            </Alert>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <TextField isRequired isInvalid={Boolean(errors.correo)} variant="secondary">
              <Label>Correo electrónico</Label>
              <Input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} />
              {errors.correo && <FieldError>{errors.correo}</FieldError>}
            </TextField>
            <TextField isRequired isInvalid={Boolean(errors.password)} variant="secondary">
              <Label>Contraseña</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              {errors.password && <FieldError>{errors.password}</FieldError>}
            </TextField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField isRequired isInvalid={Boolean(errors.curp)} variant="secondary">
                <Label>CURP</Label>
                <Input maxLength={18} value={curp} onChange={(e) => setCurp(e.target.value.toUpperCase())} />
                {errors.curp && <FieldError>{errors.curp}</FieldError>}
              </TextField>
              <TextField isRequired isInvalid={Boolean(errors.rfc)} variant="secondary">
                <Label>RFC</Label>
                <Input maxLength={13} value={rfc} onChange={(e) => setRfc(e.target.value.toUpperCase())} />
                {errors.rfc && <FieldError>{errors.rfc}</FieldError>}
              </TextField>
            </div>
            <TextField isRequired isInvalid={Boolean(errors.fechaNacimiento)} variant="secondary">
              <Label>Fecha de nacimiento</Label>
              <Input type="date" value={fechaNacimiento} onChange={(e) => setFechaNacimiento(e.target.value)} />
              {errors.fechaNacimiento && <FieldError>{errors.fechaNacimiento}</FieldError>}
            </TextField>
            <Button type="submit" variant="primary" fullWidth isDisabled={loading}>
              {loading ? 'Reactivando...' : 'Reactivar mi cuenta'}
            </Button>
          </form>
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
