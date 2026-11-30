import {
  Alert,
  Button,
  Card,
  FieldError,
  Input,
  Label,
  ListBox,
  Select,
  TextField,
  toast,
} from '@heroui/react';
import { CheckCircle2, Circle, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { extractApiError } from '@/core/http/apiClient';
import {
  ESTADO_CIVIL_OPTIONS,
  NACIONALIDAD_OPTIONS,
  PAIS_OPTIONS,
  SEXO_OPTIONS,
  getPasswordChecklist,
  stripEmptyOptionals,
  validateBirthDateAdult,
  validateCodigoPostal,
  validateCurp,
  validateEmail,
  validateOptionalName,
  validatePassword,
  validatePhone10,
  validatePositiveNumber,
  validateRegisterForm,
  validateRequiredName,
  validateRequiredText,
  validateRfc,
  type RegisterFormInput,
  type ValidationErrors,
} from '@/core/validation/validators';
import { authApi } from '@/modules/auth/data/authApi';
import { AuthShell } from '@/modules/auth/presentation/AuthShell';
import { CpAddressSelector } from '@/shared/components/CpAddressSelector';
import { PasswordInput } from '@/shared/components/PasswordInput';
import { formatThousandsInput, parseFormattedNumber } from '@/shared/utils/format';

const INITIAL_FORM: RegisterFormInput = {
  nombre: '',
  segundoNombre: '',
  apellidoPaterno: '',
  apellidoMaterno: '',
  fechaNacimiento: '',
  curp: '',
  rfc: '',
  sexo: '',
  nacionalidad: 'MEXICANA',
  estadoCivil: '',
  correoElectronico: '',
  password: '',
  confirmPassword: '',
  telefonoMovil: '',
  telefonoAlternativo: '',
  calle: '',
  numeroExterior: '',
  numeroInterior: '',
  codigoPostal: '',
  colonia: '',
  municipio: '',
  estado: '',
  pais: 'MEXICO',
  ocupacion: '',
  empresa: '',
  ingresoMensual: '',
};

export function RegisterPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [form, setForm] = useState<RegisterFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const updateField = (field: keyof RegisterFormInput, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const validateCurrentStep = (targetStep: number): boolean => {
    const stepErrors: ValidationErrors = {};
    const add = (k: string, msg: string | null) => {
      if (msg) stepErrors[k] = msg;
    };

    if (targetStep === 1) {
      add('nombre', validateRequiredName(form.nombre, 'El nombre'));
      add('segundoNombre', validateOptionalName(form.segundoNombre, 'El segundo nombre'));
      add('apellidoPaterno', validateRequiredName(form.apellidoPaterno, 'El apellido paterno'));
      add('apellidoMaterno', validateRequiredName(form.apellidoMaterno, 'El apellido materno'));
      add('fechaNacimiento', validateBirthDateAdult(form.fechaNacimiento));
      add('curp', validateCurp(form.curp));
      add('rfc', validateRfc(form.rfc));
      add('sexo', validateRequiredText(form.sexo, 'El sexo'));
      add('nacionalidad', validateRequiredText(form.nacionalidad, 'La nacionalidad'));
      add('estadoCivil', validateRequiredText(form.estadoCivil, 'El estado civil'));
    } else if (targetStep === 2) {
      add('correoElectronico', validateEmail(form.correoElectronico));
      add('password', validatePassword(form.password));
      if (form.password !== form.confirmPassword) {
        stepErrors.confirmPassword = 'Las contraseñas no coinciden.';
      }
      add('telefonoMovil', validatePhone10(form.telefonoMovil, true));
      add('telefonoAlternativo', validatePhone10(form.telefonoAlternativo || '', false));
    } else if (targetStep === 3) {
      add('calle', validateRequiredText(form.calle, 'La calle'));
      add('numeroExterior', validateRequiredText(form.numeroExterior, 'El número exterior'));
      add('codigoPostal', validateCodigoPostal(form.codigoPostal));
      add('colonia', validateRequiredText(form.colonia, 'La colonia'));
      add('municipio', validateRequiredText(form.municipio, 'El municipio'));
      add('estado', validateRequiredText(form.estado, 'El estado'));
      add('pais', validateRequiredText(form.pais, 'El país'));
    } else if (targetStep === 4) {
      add('ocupacion', validateRequiredText(form.ocupacion, 'La ocupación'));
      add('empresa', validateRequiredText(form.empresa, 'La empresa'));
      add('ingresoMensual', validatePositiveNumber(form.ingresoMensual, 'El ingreso mensual'));
    }

    setErrors(stepErrors);
    const hasErrors = Object.keys(stepErrors).length > 0;
    if (hasErrors) {
      toast.warning('Revisa los campos marcados', {
        description: 'Completa o corrige los datos obligatorios para continuar.',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return !hasErrors;
  };

  const resolveStepForFields = (fields: Record<string, string>): 1 | 2 | 3 | 4 => {
    if (
      fields.nombre ||
      fields.segundoNombre ||
      fields.apellidoPaterno ||
      fields.apellidoMaterno ||
      fields.fechaNacimiento ||
      fields.curp ||
      fields.rfc ||
      fields.sexo ||
      fields.nacionalidad ||
      fields.estadoCivil
    ) {
      return 1;
    }
    if (
      fields.correoElectronico ||
      fields.password ||
      fields.confirmPassword ||
      fields.telefonoMovil ||
      fields.telefonoAlternativo
    ) {
      return 2;
    }
    if (
      fields.calle ||
      fields.numeroExterior ||
      fields.numeroInterior ||
      fields.codigoPostal ||
      fields.colonia ||
      fields.municipio ||
      fields.estado ||
      fields.pais
    ) {
      return 3;
    }
    return 4;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const allErrors = validateRegisterForm(form);
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      setStep(resolveStepForFields(allErrors));
      toast.warning('Revisa los campos marcados', {
        description: 'Completa o corrige los datos obligatorios antes de finalizar el registro.',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setLoading(true);
    try {
      const { confirmPassword: _confirm, ...raw } = form;
      const payload = stripEmptyOptionals({
        ...raw,
        curp: form.curp.trim().toUpperCase(),
        rfc: form.rfc.trim().toUpperCase(),
        ingresoMensual: parseFormattedNumber(form.ingresoMensual),
      });
      await authApi.registerClient(payload);
      toast.success('Cuenta creada exitosamente', {
        description: 'Ya puedes iniciar sesión y vincular tu Google Authenticator.',
      });
      navigate('/login');
    } catch (err) {
      const info = extractApiError(err);
      setServerError(info.message);
      toast.danger('No se pudo completar el registro', { description: info.message });
      if (info.fieldErrors && Object.keys(info.fieldErrors).length > 0) {
        const fieldErrs = info.fieldErrors;
        setErrors((prev) => ({ ...prev, ...fieldErrs }));
        setStep(resolveStepForFields(fieldErrs));
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setLoading(false);
    }
  };

  const passChecks = getPasswordChecklist(form.password);

  return (
    <AuthShell
      title="Crear cuenta en GestoPago"
      subtitle="Campos obligatorios marcados con *."
    >
      <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        <Card.Header>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Card.Title className="flex items-center gap-2 text-lg">
              <UserPlus className="h-5 w-5 text-[#FFC93C]" />
              Registro ({step} / 4)
            </Card.Title>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4].map((num) => (
                <span
                  key={num}
                  className={`h-2 w-7 rounded-full ${
                    num <= step ? 'bg-[#FFC93C]' : 'bg-[var(--border)]'
                  }`}
                />
              ))}
            </div>
          </div>
          <Card.Description>
            {step === 1 && 'Datos personales e identificación oficial'}
            {step === 2 && 'Contacto y contraseña segura'}
            {step === 3 && 'Domicilio'}
            {step === 4 && 'Perfil laboral e ingresos'}
          </Card.Description>
        </Card.Header>

        <Card.Content>
          {serverError && (
            <Alert status="danger" className="mb-4">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Description>{serverError}</Alert.Description>
              </Alert.Content>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {step === 1 && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField isRequired isInvalid={Boolean(errors.nombre)} variant="secondary">
                    <Label>Nombre</Label>
                    <Input
                      value={form.nombre}
                      maxLength={50}
                      onChange={(e) => updateField('nombre', e.target.value)}
                    />
                    {errors.nombre && <FieldError>{errors.nombre}</FieldError>}
                  </TextField>

                  <TextField isInvalid={Boolean(errors.segundoNombre)} variant="secondary">
                    <Label>Segundo nombre (opcional)</Label>
                    <Input
                      value={form.segundoNombre || ''}
                      maxLength={50}
                      onChange={(e) => updateField('segundoNombre', e.target.value)}
                    />
                    {errors.segundoNombre && <FieldError>{errors.segundoNombre}</FieldError>}
                  </TextField>

                  <TextField isRequired isInvalid={Boolean(errors.apellidoPaterno)} variant="secondary">
                    <Label>Apellido paterno</Label>
                    <Input
                      value={form.apellidoPaterno}
                      maxLength={50}
                      onChange={(e) => updateField('apellidoPaterno', e.target.value)}
                    />
                    {errors.apellidoPaterno && <FieldError>{errors.apellidoPaterno}</FieldError>}
                  </TextField>

                  <TextField isRequired isInvalid={Boolean(errors.apellidoMaterno)} variant="secondary">
                    <Label>Apellido materno</Label>
                    <Input
                      value={form.apellidoMaterno}
                      maxLength={50}
                      onChange={(e) => updateField('apellidoMaterno', e.target.value)}
                    />
                    {errors.apellidoMaterno && <FieldError>{errors.apellidoMaterno}</FieldError>}
                  </TextField>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <TextField isRequired isInvalid={Boolean(errors.fechaNacimiento)} variant="secondary">
                    <Label>Fecha de nacimiento</Label>
                    <Input
                      type="date"
                      value={form.fechaNacimiento}
                      onChange={(e) => updateField('fechaNacimiento', e.target.value)}
                    />
                    {errors.fechaNacimiento && <FieldError>{errors.fechaNacimiento}</FieldError>}
                  </TextField>

                  <TextField isRequired isInvalid={Boolean(errors.curp)} variant="secondary">
                    <Label>CURP (18 caracteres)</Label>
                    <Input
                      value={form.curp}
                      maxLength={18}
                      placeholder="AAAA000000HAAAAAA0"
                      onChange={(e) => updateField('curp', e.target.value.toUpperCase())}
                    />
                    {errors.curp && <FieldError>{errors.curp}</FieldError>}
                  </TextField>

                  <TextField isRequired isInvalid={Boolean(errors.rfc)} variant="secondary">
                    <Label>RFC</Label>
                    <Input
                      value={form.rfc}
                      maxLength={13}
                      placeholder="AAAA000000AA0"
                      onChange={(e) => updateField('rfc', e.target.value.toUpperCase())}
                    />
                    {errors.rfc && <FieldError>{errors.rfc}</FieldError>}
                  </TextField>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Select
                    isRequired
                    fullWidth
                    placeholder="Selecciona"
                    variant="secondary"
                    isInvalid={Boolean(errors.sexo)}
                    selectedKey={form.sexo || null}
                    onSelectionChange={(k) => updateField('sexo', k ? String(k) : '')}
                  >
                    <Label>Sexo</Label>
                    <Select.Trigger>
                      <Select.Value />
                      <Select.Indicator />
                    </Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        {SEXO_OPTIONS.map((op) => (
                          <ListBox.Item key={op.id} id={op.id} textValue={op.label}>
                            {op.label}
                            <ListBox.ItemIndicator />
                          </ListBox.Item>
                        ))}
                      </ListBox>
                    </Select.Popover>
                    {errors.sexo && <FieldError>{errors.sexo}</FieldError>}
                  </Select>

                  <Select
                    isRequired
                    fullWidth
                    variant="secondary"
                    isInvalid={Boolean(errors.nacionalidad)}
                    selectedKey={form.nacionalidad}
                    onSelectionChange={(k) => updateField('nacionalidad', k ? String(k) : '')}
                  >
                    <Label>Nacionalidad</Label>
                    <Select.Trigger>
                      <Select.Value />
                      <Select.Indicator />
                    </Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        {NACIONALIDAD_OPTIONS.map((op) => (
                          <ListBox.Item key={op.id} id={op.id} textValue={op.label}>
                            {op.label}
                            <ListBox.ItemIndicator />
                          </ListBox.Item>
                        ))}
                      </ListBox>
                    </Select.Popover>
                    {errors.nacionalidad && <FieldError>{errors.nacionalidad}</FieldError>}
                  </Select>

                  <Select
                    isRequired
                    fullWidth
                    placeholder="Selecciona"
                    variant="secondary"
                    isInvalid={Boolean(errors.estadoCivil)}
                    selectedKey={form.estadoCivil || null}
                    onSelectionChange={(k) => updateField('estadoCivil', k ? String(k) : '')}
                  >
                    <Label>Estado civil</Label>
                    <Select.Trigger>
                      <Select.Value />
                      <Select.Indicator />
                    </Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        {ESTADO_CIVIL_OPTIONS.map((op) => (
                          <ListBox.Item key={op.id} id={op.id} textValue={op.label}>
                            {op.label}
                            <ListBox.ItemIndicator />
                          </ListBox.Item>
                        ))}
                      </ListBox>
                    </Select.Popover>
                    {errors.estadoCivil && <FieldError>{errors.estadoCivil}</FieldError>}
                  </Select>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <TextField isRequired isInvalid={Boolean(errors.correoElectronico)} variant="secondary">
                  <Label>Correo electrónico (Gmail / Outlook / Hotmail)</Label>
                  <Input
                    type="email"
                    maxLength={100}
                    value={form.correoElectronico}
                    onChange={(e) => updateField('correoElectronico', e.target.value)}
                  />
                  {errors.correoElectronico && <FieldError>{errors.correoElectronico}</FieldError>}
                </TextField>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField isRequired fullWidth isInvalid={Boolean(errors.password)} variant="secondary">
                    <Label>Contraseña</Label>
                    <PasswordInput
                      value={form.password}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      onChange={(val) => updateField('password', val)}
                    />
                    {errors.password && <FieldError>{errors.password}</FieldError>}
                  </TextField>

                  <TextField isRequired fullWidth isInvalid={Boolean(errors.confirmPassword)} variant="secondary">
                    <Label>Confirmar contraseña</Label>
                    <PasswordInput
                      value={form.confirmPassword || ''}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      onChange={(val) => updateField('confirmPassword', val)}
                    />
                    {errors.confirmPassword && <FieldError>{errors.confirmPassword}</FieldError>}
                  </TextField>
                </div>

                <div className="grid grid-cols-1 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3 sm:grid-cols-2">
                  {passChecks.map((item) => (
                    <div key={item.label} className="flex items-center gap-2 text-xs">
                      {item.met ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-[var(--muted)]" />
                      )}
                      <span className={item.met ? 'text-[var(--foreground)] font-medium' : 'text-[var(--muted)]'}>
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField isRequired isInvalid={Boolean(errors.telefonoMovil)} variant="secondary">
                    <Label>Teléfono móvil (10 dígitos)</Label>
                    <Input
                      inputMode="numeric"
                      maxLength={10}
                      value={form.telefonoMovil}
                      onChange={(e) => updateField('telefonoMovil', e.target.value.replace(/\D/g, '').slice(0, 10))}
                    />
                    {errors.telefonoMovil && <FieldError>{errors.telefonoMovil}</FieldError>}
                  </TextField>

                  <TextField isInvalid={Boolean(errors.telefonoAlternativo)} variant="secondary">
                    <Label>Teléfono alternativo (opcional)</Label>
                    <Input
                      inputMode="numeric"
                      maxLength={10}
                      value={form.telefonoAlternativo || ''}
                      onChange={(e) =>
                        updateField('telefonoAlternativo', e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                    />
                    {errors.telefonoAlternativo && <FieldError>{errors.telefonoAlternativo}</FieldError>}
                  </TextField>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <TextField isRequired isInvalid={Boolean(errors.calle)} variant="secondary">
                      <Label>Calle</Label>
                      <Input value={form.calle} onChange={(e) => updateField('calle', e.target.value)} />
                      {errors.calle && <FieldError>{errors.calle}</FieldError>}
                    </TextField>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <TextField isRequired isInvalid={Boolean(errors.numeroExterior)} variant="secondary">
                      <Label>No. Ext.</Label>
                      <Input
                        value={form.numeroExterior}
                        onChange={(e) => updateField('numeroExterior', e.target.value)}
                      />
                      {errors.numeroExterior && <FieldError>{errors.numeroExterior}</FieldError>}
                    </TextField>
                    <TextField variant="secondary">
                      <Label>No. Int.</Label>
                      <Input
                        value={form.numeroInterior || ''}
                        onChange={(e) => updateField('numeroInterior', e.target.value)}
                      />
                    </TextField>
                  </div>
                </div>

                <CpAddressSelector
                  codigoPostal={form.codigoPostal}
                  colonia={form.colonia}
                  municipio={form.municipio}
                  estado={form.estado}
                  errors={{
                    codigoPostal: errors.codigoPostal,
                    colonia: errors.colonia,
                    municipio: errors.municipio,
                    estado: errors.estado,
                  }}
                  onChange={(patch) => {
                    setForm((prev) => ({ ...prev, ...patch }));
                    setErrors((prev) => {
                      const next = { ...prev };
                      for (const k of Object.keys(patch)) delete next[k];
                      return next;
                    });
                  }}
                />

                <Select
                  isRequired
                  fullWidth
                  variant="secondary"
                  isInvalid={Boolean(errors.pais)}
                  selectedKey={form.pais}
                  onSelectionChange={(k) => updateField('pais', k ? String(k) : '')}
                >
                  <Label>País</Label>
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox>
                      {PAIS_OPTIONS.map((op) => (
                        <ListBox.Item key={op.id} id={op.id} textValue={op.label}>
                          {op.label}
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                  {errors.pais && <FieldError>{errors.pais}</FieldError>}
                </Select>
              </>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <TextField isRequired isInvalid={Boolean(errors.ocupacion)} variant="secondary">
                  <Label>Ocupación</Label>
                  <Input
                    value={form.ocupacion}
                    placeholder="Ej. Ingeniero de Software"
                    onChange={(e) => updateField('ocupacion', e.target.value)}
                  />
                  {errors.ocupacion && <FieldError>{errors.ocupacion}</FieldError>}
                </TextField>

                <TextField isRequired isInvalid={Boolean(errors.empresa)} variant="secondary">
                  <Label>Empresa o negocio</Label>
                  <Input
                    value={form.empresa}
                    placeholder="Ej. Tecnología Global S.A."
                    onChange={(e) => updateField('empresa', e.target.value)}
                  />
                  {errors.empresa && <FieldError>{errors.empresa}</FieldError>}
                </TextField>

                <TextField isRequired isInvalid={Boolean(errors.ingresoMensual)} variant="secondary">
                  <Label>Ingreso mensual neto (MXN)</Label>
                  <Input
                    type="text"
                    inputMode="decimal"
                    placeholder="Ej. 15,000.00"
                    value={form.ingresoMensual}
                    onChange={(e) => updateField('ingresoMensual', formatThousandsInput(e.target.value))}
                  />
                  {errors.ingresoMensual && <FieldError>{errors.ingresoMensual}</FieldError>}
                </TextField>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              {step > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  onPress={() => setStep((prev) => (prev - 1) as 1 | 2 | 3 | 4)}
                >
                  Anterior
                </Button>
              ) : (
                <span />
              )}

              {step < 4 ? (
                <Button
                  type="button"
                  variant="primary"
                  onPress={() => {
                    if (validateCurrentStep(step)) {
                      setStep((prev) => (prev + 1) as 1 | 2 | 3 | 4);
                    }
                  }}
                >
                  Siguiente
                </Button>
              ) : (
                <Button type="submit" variant="primary" isDisabled={loading}>
                  {loading ? 'Registrando cuenta...' : 'Finalizar registro'}
                </Button>
              )}
            </div>
          </form>
        </Card.Content>

        <Card.Footer className="justify-center border-t border-[var(--border)] py-4 text-sm text-[var(--muted)]">
          ¿Ya tienes cuenta?&nbsp;
          <Link to="/login" className="font-semibold text-[var(--foreground)] underline decoration-[#FFC93C] underline-offset-4">
            Iniciar sesión
          </Link>
        </Card.Footer>
      </Card>
    </AuthShell>
  );
}
