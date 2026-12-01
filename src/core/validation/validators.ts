export const REGEX_LETRAS = /^(?=.*[a-zA-ZáéíóúÁÉÍÓÚñÑ])[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
export const REGEX_CURP = /^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z\d]\d$/;
export const REGEX_RFC = /^[A-ZÑ&]{3,4}\d{6}[A-V1-9][A-Z1-9][0-9A]$/;
export const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const REGEX_PASSWORD = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=!_\-]).{8,}$/;
export const REGEX_TELEFONO_10 = /^\d{10}$/;
export const REGEX_CP_5 = /^\d{5}$/;
export const REGEX_OTP_6 = /^\d{6}$/;

export const SEXO_OPTIONS = [
  { id: 'MASCULINO', label: 'Masculino' },
  { id: 'FEMENINO', label: 'Femenino' },
  { id: 'OTRO', label: 'Otro' },
  { id: 'PREFIERO_NO_DECIRLO', label: 'Prefiero no decirlo' },
] as const;

export const NACIONALIDAD_OPTIONS = [
  { id: 'MEXICANA', label: 'Mexicana' },
] as const;

export const ESTADO_CIVIL_OPTIONS = [
  { id: 'SOLTERO', label: 'Soltero(a)' },
  { id: 'CASADO', label: 'Casado(a)' },
  { id: 'DIVORCIADO', label: 'Divorciado(a)' },
  { id: 'VIUDO', label: 'Viudo(a)' },
  { id: 'CONCUBINATO', label: 'Concubinato' },
] as const;

export const PAIS_OPTIONS = [
  { id: 'MEXICO', label: 'México' },
] as const;

export const OCUPACION_OPTIONS = [
  { id: 'Estudiante', label: 'Estudiante' },
  { id: 'Empleado(a) sector privado', label: 'Empleado(a) sector privado' },
  { id: 'Empleado(a) sector público', label: 'Empleado(a) sector público' },
  { id: 'Profesionista independiente / Freelance', label: 'Profesionista independiente / Freelance' },
  { id: 'Comerciante / Negocio propio', label: 'Comerciante / Negocio propio' },
  { id: 'Empresario(a)', label: 'Empresario(a)' },
  { id: 'Docente / Investigador(a)', label: 'Docente / Investigador(a)' },
  { id: 'Personal de salud', label: 'Personal de salud' },
  { id: 'Ingeniero(a) / Tecnología', label: 'Ingeniero(a) / Tecnología' },
  { id: 'Técnico / Oficio especializado', label: 'Técnico / Oficio especializado' },
  { id: 'Hogar', label: 'Hogar' },
  { id: 'Jubilado(a) / Pensionado(a)', label: 'Jubilado(a) / Pensionado(a)' },
  { id: 'Otro', label: 'Otro' },
] as const;

export interface IncomeRangeOption {
  id: string;
  label: string;
  min: number;
  max: number | null;
}

export const INGRESO_MENSUAL_OPTIONS: readonly IncomeRangeOption[] = [
  { id: '5000', label: 'Menos de $5,000 MXN', min: 0, max: 5000 },
  { id: '10000', label: '$5,001 a $10,000 MXN', min: 5000.01, max: 10000 },
  { id: '15000', label: '$10,001 a $20,000 MXN', min: 10000.01, max: 20000 },
  { id: '27500', label: '$20,001 a $35,000 MXN', min: 20000.01, max: 35000 },
  { id: '42500', label: '$35,001 a $50,000 MXN', min: 35000.01, max: 50000 },
  { id: '65000', label: '$50,001 a $80,000 MXN', min: 50000.01, max: 80000 },
  { id: '100000', label: 'Más de $80,000 MXN', min: 80000.01, max: null },
] as const;

export function resolveIngresoMensualRangeId(amount?: number | string | null): string {
  if (amount === undefined || amount === null || amount === '') return '';
  const num = typeof amount === 'string' ? Number(amount.replace(/,/g, '').trim()) : amount;
  if (!Number.isFinite(num) || num <= 0) return '';
  const found = INGRESO_MENSUAL_OPTIONS.find(
    (opt) => num >= opt.min && (opt.max === null || num <= opt.max)
  );
  return found ? found.id : INGRESO_MENSUAL_OPTIONS[INGRESO_MENSUAL_OPTIONS.length - 1].id;
}

export function formatIngresoMensualRange(amount?: number | null): string {
  const id = resolveIngresoMensualRangeId(amount);
  const found = INGRESO_MENSUAL_OPTIONS.find((opt) => opt.id === id);
  return found ? found.label : '—';
}

export const ESTATUS_CUENTA_OPTIONS = [
  { id: 'ACTIVA', label: 'Activa' },
  { id: 'INACTIVA', label: 'Inactiva' },
  { id: 'BLOQUEADA', label: 'Bloqueada' },
] as const;

export const ROL_OPTIONS = [
  { id: 'CLIENTE', label: 'Cliente' },
  { id: 'ADMIN', label: 'Administrador' },
] as const;

export const CATEGORIAS_GESTOPAGO = [
  { id: '1', label: 'Recargas Movistar' },
  { id: '2', label: 'Recargas Telcel' },
  { id: '3', label: 'Recargas AT&T' },
  { id: '4', label: 'Recargas Unefon' },
  { id: '5', label: 'Pago de Servicios' },
  { id: '6', label: 'Nextel / Telefonía' },
  { id: '7', label: 'Impuestos y Gobierno' },
  { id: '8', label: 'Productos Financieros' },
  { id: '9', label: 'Venta por Catálogo' },
  { id: '10', label: 'Pines y Tarjetas Prepago' },
  { id: '11', label: 'Entretenimiento y Gift Cards' },
  { id: '12', label: 'Recargas Virgin Mobile' },
  { id: '13', label: 'Otras Recargas y Telefonía Virtual' },
  { id: '14', label: 'Seguros' },
  { id: '15', label: 'Agua Potable' },
  { id: '16', label: 'Juegos y Sorteos' },
  { id: '17', label: 'Recargas MazTiempo' },
  { id: '18', label: 'Autopistas y Transportes' },
  { id: '19', label: 'Internet Prepago' },
  { id: '50', label: 'Pagos Digitales y SPEI' },
  { id: '60', label: 'Envíos de Dinero / Cash-In' },
] as const;

export type ValidationErrors = Record<string, string>;

const PASSWORD_KEYS = new Set(['password', 'nuevaPassword']);

export function isBlank(value: string | null | undefined): boolean {
  return !value || value.trim().length === 0;
}

export function sanitizePayload<T>(data: T): T {
  if (data === null || data === undefined || typeof data !== 'object') {
    return data;
  }
  if (typeof FormData !== 'undefined' && data instanceof FormData) {
    return data;
  }
  if (Array.isArray(data)) {
    return data.map((item) => sanitizePayload(item)) as unknown as T;
  }
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    if (value === undefined) continue;
    if (typeof value === 'string') {
      cleaned[key] = PASSWORD_KEYS.has(key) ? value : value.trim();
    } else if (value !== null && typeof value === 'object') {
      cleaned[key] = sanitizePayload(value);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned as T;
}

export function validatePriceRange(minStr: string, maxStr: string): string | null {
  const hasMin = !isBlank(minStr);
  const hasMax = !isBlank(maxStr);
  const min = hasMin ? Number(minStr.trim()) : null;
  const max = hasMax ? Number(maxStr.trim()) : null;
  if (min !== null && (!Number.isFinite(min) || min < 0)) {
    return 'El precio mínimo debe ser mayor o igual a cero.';
  }
  if (max !== null && (!Number.isFinite(max) || max < 0)) {
    return 'El precio máximo debe ser mayor o igual a cero.';
  }
  if (min !== null && max !== null && min > max) {
    return 'El precio mínimo no puede ser mayor que el precio máximo.';
  }
  return null;
}

export function stripEmptyOptionals<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined || value === null) continue;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed.length === 0) continue;
      result[key] = trimmed;
    } else {
      result[key] = value;
    }
  }
  return result as Partial<T>;
}

export function validateRequiredName(value: string, label: string): string | null {
  const v = value.trim();
  if (!v) return `${label} es obligatorio.`;
  if (!REGEX_LETRAS.test(v)) return `${label}: solo letras y espacios.`;
  if (v.length < 3 || v.length > 50) return `${label}: mínimo 3 caracteres (máx. 50).`;
  return null;
}

export function validateOptionalName(value: string | undefined, label: string): string | null {
  if (!value || !value.trim()) return null;
  const v = value.trim();
  if (!REGEX_LETRAS.test(v)) return `${label}: solo letras y espacios.`;
  if (v.length < 3 || v.length > 50) return `${label}: mínimo 3 caracteres si se ingresa.`;
  return null;
}

export function validateBirthDateAdult(dateStr: string): string | null {
  const v = dateStr.trim();
  if (!v) return 'Ingresa tu fecha de nacimiento.';
  const parts = v.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 'Formato de fecha inválido.';
  const [y, m, d] = parts;
  const birth = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (birth >= today) return 'Debe ser una fecha pasada.';
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  if (age < 18) return 'Debes ser mayor de edad (+18 años).';
  return null;
}

export function validateCurp(value: string): string | null {
  const v = value.trim().toUpperCase();
  if (!v) return 'La CURP es obligatoria (18 caracteres).';
  if (v.length < 18) return `CURP incompleta (${v.length}/18 caracteres).`;
  if (!REGEX_CURP.test(v)) return 'Estructura de CURP oficial inválida.';
  return null;
}

export function validateRfc(value: string): string | null {
  const v = value.trim().toUpperCase();
  if (!v) return 'El RFC es obligatorio (12 o 13 caracteres).';
  if (v.length < 12) return `RFC incompleto (${v.length}/13 caracteres).`;
  if (!REGEX_RFC.test(v)) return 'Estructura de RFC con homoclave inválida.';
  return null;
}

export function validateEmail(value: string): string | null {
  const v = value.trim();
  if (!v) return 'El correo electrónico es obligatorio.';
  if (v.length > 100) return 'Máximo 100 caracteres.';
  if (!REGEX_EMAIL.test(v)) return 'Ingresa un correo válido (ej. usuario@gmail.com).';
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value) return 'La contraseña es obligatoria.';
  if (!REGEX_PASSWORD.test(value)) {
    return 'Debe cumplir las 5 reglas de seguridad abajo.';
  }
  return null;
}

export function validatePhone10(value: string, required = true): string | null {
  const v = value.trim();
  if (!v) return required ? 'El teléfono es obligatorio (10 dígitos).' : null;
  if (v.length < 10 || !REGEX_TELEFONO_10.test(v)) {
    return `Teléfono incompleto (${v.length}/10 dígitos).`;
  }
  return null;
}

export function validateCodigoPostal(value: string): string | null {
  const v = value.trim();
  if (!v) return 'El código postal es obligatorio (5 dígitos).';
  if (v.length < 5 || !REGEX_CP_5.test(v)) {
    return `Código postal incompleto (${v.length}/5 dígitos).`;
  }
  return null;
}

export function validateRequiredText(value: string, label: string, minLength = 1): string | null {
  const v = value.trim();
  if (!v) return `${label} es obligatorio.`;
  if (minLength > 1 && v.length < minLength) {
    return `${label}: mínimo ${minLength} caracteres.`;
  }
  return null;
}

export function validatePositiveNumber(value: string | number, label: string): string | null {
  if (value === null || value === undefined) return `${label} es obligatorio.`;
  const normalized = typeof value === 'string' ? value.replace(/,/g, '').trim() : value;
  if (normalized === '') return `${label} es obligatorio.`;
  const num = typeof normalized === 'string' ? Number(normalized) : normalized;
  if (!Number.isFinite(num)) {
    return `${label} debe ser un número válido.`;
  }
  if (num <= 0) return `${label} debe ser mayor a cero.`;
  return null;
}

export function validateDepositAmount(value: string | number): string | null {
  if (value === null || value === undefined) return 'El monto a depositar es obligatorio.';
  const normalized = typeof value === 'string' ? value.replace(/,/g, '').trim() : value;
  if (normalized === '') return 'El monto a depositar es obligatorio.';
  const num = typeof normalized === 'string' ? Number(normalized) : normalized;
  if (!Number.isFinite(num)) return 'El monto a depositar debe ser numérico.';
  if (num < 1) return 'El monto mínimo de depósito es $1.00 MXN.';
  if (num > 50000) return 'El monto máximo por depósito es $50,000.00 MXN.';
  return null;
}

export function validateOtp6(value: string, label = 'código'): string | null {
  const v = value.trim();
  if (!v) return `El ${label} es obligatorio.`;
  if (!REGEX_OTP_6.test(v)) return `El ${label} debe contener exactamente 6 dígitos.`;
  return null;
}

export function getPasswordChecklist(password: string) {
  return [
    { label: 'Mínimo 8 caracteres', met: password.length >= 8 },
    { label: 'Una letra mayúscula (A-Z)', met: /[A-Z]/.test(password) },
    { label: 'Una letra minúscula (a-z)', met: /[a-z]/.test(password) },
    { label: 'Un número (0-9)', met: /\d/.test(password) },
    { label: 'Un carácter especial (@#$%^&+=!_-)', met: /[@#$%^&+=!_\-]/.test(password) },
  ];
}

export interface RegisterFormInput {
  nombre: string;
  segundoNombre?: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  fechaNacimiento: string;
  curp: string;
  rfc: string;
  sexo: string;
  nacionalidad: string;
  estadoCivil: string;
  correoElectronico: string;
  password: string;
  confirmPassword?: string;
  telefonoMovil: string;
  telefonoAlternativo?: string;
  calle: string;
  numeroExterior: string;
  numeroInterior?: string;
  codigoPostal: string;
  colonia: string;
  municipio: string;
  estado: string;
  pais: string;
  ocupacion: string;
  empresa: string;
  ingresoMensual: string;
}

export function validateRegisterField(
  field: keyof RegisterFormInput,
  input: RegisterFormInput
): string | null {
  switch (field) {
    case 'nombre':
      return validateRequiredName(input.nombre, 'El nombre');
    case 'segundoNombre':
      return validateOptionalName(input.segundoNombre, 'El segundo nombre');
    case 'apellidoPaterno':
      return validateRequiredName(input.apellidoPaterno, 'El apellido paterno');
    case 'apellidoMaterno':
      return validateRequiredName(input.apellidoMaterno, 'El apellido materno');
    case 'fechaNacimiento':
      return validateBirthDateAdult(input.fechaNacimiento);
    case 'curp':
      return validateCurp(input.curp);
    case 'rfc':
      return validateRfc(input.rfc);
    case 'sexo':
      return validateRequiredText(input.sexo, 'El sexo');
    case 'estadoCivil':
      return validateRequiredText(input.estadoCivil, 'El estado civil');
    case 'correoElectronico':
      return validateEmail(input.correoElectronico);
    case 'password':
      return validatePassword(input.password);
    case 'confirmPassword':
      if (!input.confirmPassword) return 'Confirma tu contraseña.';
      return input.password !== input.confirmPassword ? 'Las contraseñas no coinciden.' : null;
    case 'telefonoMovil':
      return validatePhone10(input.telefonoMovil, true);
    case 'telefonoAlternativo':
      return validatePhone10(input.telefonoAlternativo || '', false);
    case 'calle':
      return validateRequiredText(input.calle, 'La calle', 3);
    case 'numeroExterior':
      return validateRequiredText(input.numeroExterior, 'El número exterior');
    case 'codigoPostal':
      return validateCodigoPostal(input.codigoPostal);
    case 'colonia':
      return validateRequiredText(input.colonia, 'La colonia');
    case 'municipio':
      return validateRequiredText(input.municipio, 'El municipio');
    case 'estado':
      return validateRequiredText(input.estado, 'El estado');
    case 'ocupacion':
      return validateRequiredText(input.ocupacion, 'La ocupación');
    case 'empresa':
      return validateRequiredText(input.empresa, 'La empresa', 2);
    case 'ingresoMensual':
      return validatePositiveNumber(input.ingresoMensual, 'El rango de ingreso mensual');
    default:
      return null;
  }
}

export function validateRegisterForm(input: RegisterFormInput): ValidationErrors {
  const errors: ValidationErrors = {};
  const fields: Array<keyof RegisterFormInput> = [
    'nombre',
    'segundoNombre',
    'apellidoPaterno',
    'apellidoMaterno',
    'fechaNacimiento',
    'curp',
    'rfc',
    'sexo',
    'estadoCivil',
    'correoElectronico',
    'password',
    'telefonoMovil',
    'telefonoAlternativo',
    'calle',
    'numeroExterior',
    'codigoPostal',
    'colonia',
    'municipio',
    'estado',
    'ocupacion',
    'empresa',
    'ingresoMensual',
  ];
  for (const field of fields) {
    const msg = validateRegisterField(field, input);
    if (msg) errors[field] = msg;
  }
  if (input.confirmPassword !== undefined && input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Las contraseñas no coinciden.';
  }
  return errors;
}

export interface ProfileFormInput {
  nombre: string;
  segundoNombre?: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  correoElectronico: string;
  telefonoMovil: string;
  telefonoAlternativo?: string;
  ocupacion: string;
  empresa: string;
  ingresoMensual: string;
  calle: string;
  numeroExterior: string;
  numeroInterior?: string;
  codigoPostal: string;
  colonia: string;
  municipio: string;
  estado: string;
}

export function validateProfileField(
  field: keyof ProfileFormInput,
  input: ProfileFormInput
): string | null {
  switch (field) {
    case 'nombre':
      return validateRequiredName(input.nombre, 'El nombre');
    case 'segundoNombre':
      return validateOptionalName(input.segundoNombre, 'El segundo nombre');
    case 'apellidoPaterno':
      return validateRequiredName(input.apellidoPaterno, 'El apellido paterno');
    case 'apellidoMaterno':
      return validateRequiredName(input.apellidoMaterno, 'El apellido materno');
    case 'correoElectronico':
      return validateEmail(input.correoElectronico);
    case 'telefonoMovil':
      return validatePhone10(input.telefonoMovil, true);
    case 'telefonoAlternativo':
      return validatePhone10(input.telefonoAlternativo || '', false);
    case 'ocupacion':
      return validateRequiredText(input.ocupacion, 'La ocupación');
    case 'empresa':
      return validateRequiredText(input.empresa, 'La empresa', 2);
    case 'ingresoMensual':
      return validatePositiveNumber(input.ingresoMensual, 'El rango de ingreso mensual');
    case 'calle':
      return validateRequiredText(input.calle, 'La calle', 3);
    case 'numeroExterior':
      return validateRequiredText(input.numeroExterior, 'El número exterior');
    case 'codigoPostal':
      return validateCodigoPostal(input.codigoPostal);
    case 'colonia':
      return validateRequiredText(input.colonia, 'La colonia');
    case 'municipio':
      return validateRequiredText(input.municipio, 'El municipio');
    case 'estado':
      return validateRequiredText(input.estado, 'El estado');
    default:
      return null;
  }
}

export function validateProfileForm(input: ProfileFormInput): ValidationErrors {
  const errors: ValidationErrors = {};
  const fields: Array<keyof ProfileFormInput> = [
    'nombre',
    'segundoNombre',
    'apellidoPaterno',
    'apellidoMaterno',
    'correoElectronico',
    'telefonoMovil',
    'telefonoAlternativo',
    'ocupacion',
    'empresa',
    'ingresoMensual',
    'calle',
    'numeroExterior',
    'codigoPostal',
    'colonia',
    'municipio',
    'estado',
  ];
  for (const field of fields) {
    const msg = validateProfileField(field, input);
    if (msg) errors[field] = msg;
  }
  return errors;
}

export function validatePaymentInput(params: {
  numeroCuenta: string;
  tipoOperacion: 'RECARGA' | 'GIFTCARD' | 'PAGO_SERVICIO';
  esMontoVariable: boolean;
  precioCatalogo: number;
  montoIngresado: string;
  telefono: string;
  referencia: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!params.numeroCuenta.trim()) {
    errors.numeroCuenta = 'Debes seleccionar una cuenta origen.';
  }
  if (params.tipoOperacion === 'RECARGA') {
    const telErr = validatePhone10(params.telefono, true);
    if (telErr) errors.telefono = telErr;
  } else if (params.tipoOperacion === 'PAGO_SERVICIO') {
    if (!params.referencia.trim()) {
      errors.referencia = 'La referencia o número de recibo es obligatoria.';
    }
    if (params.telefono.trim()) {
      const telErr = validatePhone10(params.telefono, false);
      if (telErr) errors.telefono = telErr;
    }
  }

  if (params.esMontoVariable) {
    const min = params.precioCatalogo > 0 ? params.precioCatalogo : 5;
    const monto = Number(params.montoIngresado);
    if (!params.montoIngresado || Number.isNaN(monto)) {
      errors.monto = 'El monto del servicio es obligatorio.';
    } else if (monto < min || monto > 25000) {
      errors.monto = `El monto debe estar entre $${min.toFixed(2)} y $25,000.00 MXN.`;
    }
  }
  return errors;
}

export function validateAdminProductForm(input: {
  idProducto: string;
  idServicio: string;
  servicio: string;
  producto: string;
  precio: string;
  idCatTipoServicio: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.idProducto.trim()) errors.idProducto = 'El idProducto es obligatorio.';
  if (!input.idServicio.trim()) errors.idServicio = 'El idServicio es obligatorio.';
  if (!input.servicio.trim()) errors.servicio = 'El nombre del proveedor es obligatorio.';
  if (!input.producto.trim()) errors.producto = 'El nombre del producto es obligatorio.';
  if (!input.idCatTipoServicio.trim()) errors.idCatTipoServicio = 'La categoría es obligatoria.';
  const precioNum = Number(input.precio);
  if (input.precio === '' || Number.isNaN(precioNum) || precioNum < 0) {
    errors.precio = 'El precio debe ser 0 (monto abierto) o mayor a 0.';
  }
  return errors;
}

export function validateAdminUserForm(input: { correo: string; password: string }): ValidationErrors {
  const errors: ValidationErrors = {};
  const emailErr = validateEmail(input.correo);
  const passErr = validatePassword(input.password);
  if (emailErr) errors.correo = emailErr;
  if (passErr) errors.password = passErr;
  return errors;
}
