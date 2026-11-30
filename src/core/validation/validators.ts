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
  if (v.length < 2 || v.length > 50) return `${label} debe tener entre 2 y 50 caracteres.`;
  if (!REGEX_LETRAS.test(v)) return `${label} solo puede contener letras y espacios.`;
  return null;
}

export function validateOptionalName(value: string | undefined, label: string): string | null {
  if (!value || !value.trim()) return null;
  const v = value.trim();
  if (v.length > 50) return `${label} no puede exceder los 50 caracteres.`;
  if (!REGEX_LETRAS.test(v)) return `${label} solo puede contener letras y espacios.`;
  return null;
}

export function validateBirthDateAdult(dateStr: string): string | null {
  const v = dateStr.trim();
  if (!v) return 'La fecha de nacimiento es obligatoria.';
  const parts = v.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 'Formato de fecha inválido.';
  const [y, m, d] = parts;
  const birth = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (birth >= today) return 'La fecha de nacimiento debe ser en el pasado.';
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  if (age < 18) return 'Debes ser mayor de edad (18 años o más).';
  return null;
}

export function validateCurp(value: string): string | null {
  const v = value.trim().toUpperCase();
  if (!v) return 'La CURP es obligatoria.';
  if (!REGEX_CURP.test(v)) return 'El formato de la CURP es inválido (18 caracteres oficiales).';
  return null;
}

export function validateRfc(value: string): string | null {
  const v = value.trim().toUpperCase();
  if (!v) return 'El RFC es obligatorio.';
  if (!REGEX_RFC.test(v)) return 'El formato del RFC es inválido (12 o 13 caracteres).';
  return null;
}

export function validateEmail(value: string): string | null {
  const v = value.trim();
  if (!v) return 'El correo electrónico es obligatorio.';
  if (v.length > 100) return 'El correo no puede exceder los 100 caracteres.';
  if (!REGEX_EMAIL.test(v)) return 'Debe tener un formato de correo electrónico válido.';
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value) return 'La contraseña es obligatoria.';
  if (!REGEX_PASSWORD.test(value)) {
    return 'Mínimo 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial (@#$%^&+=!_-).';
  }
  return null;
}

export function validatePhone10(value: string, required = true): string | null {
  const v = value.trim();
  if (!v) return required ? 'El teléfono móvil es obligatorio.' : null;
  if (!REGEX_TELEFONO_10.test(v)) return 'El teléfono debe contener exactamente 10 dígitos numéricos.';
  return null;
}

export function validateCodigoPostal(value: string): string | null {
  const v = value.trim();
  if (!v) return 'El código postal es obligatorio.';
  if (!REGEX_CP_5.test(v)) return 'El código postal debe contener exactamente 5 dígitos.';
  return null;
}

export function validateRequiredText(value: string, label: string): string | null {
  if (!value.trim()) return `${label} es obligatorio.`;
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

export function validateRegisterForm(input: RegisterFormInput): ValidationErrors {
  const errors: ValidationErrors = {};
  const assign = (field: string, msg: string | null) => {
    if (msg) errors[field] = msg;
  };

  assign('nombre', validateRequiredName(input.nombre, 'El nombre'));
  assign('segundoNombre', validateOptionalName(input.segundoNombre, 'El segundo nombre'));
  assign('apellidoPaterno', validateRequiredName(input.apellidoPaterno, 'El apellido paterno'));
  assign('apellidoMaterno', validateRequiredName(input.apellidoMaterno, 'El apellido materno'));
  assign('fechaNacimiento', validateBirthDateAdult(input.fechaNacimiento));
  assign('curp', validateCurp(input.curp));
  assign('rfc', validateRfc(input.rfc));
  assign('sexo', validateRequiredText(input.sexo, 'El sexo'));
  assign('nacionalidad', validateRequiredText(input.nacionalidad, 'La nacionalidad'));
  assign('estadoCivil', validateRequiredText(input.estadoCivil, 'El estado civil'));
  assign('correoElectronico', validateEmail(input.correoElectronico));
  assign('password', validatePassword(input.password));
  if (input.confirmPassword !== undefined && input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Las contraseñas no coinciden.';
  }
  assign('telefonoMovil', validatePhone10(input.telefonoMovil, true));
  assign('telefonoAlternativo', validatePhone10(input.telefonoAlternativo || '', false));
  assign('calle', validateRequiredText(input.calle, 'La calle'));
  assign('numeroExterior', validateRequiredText(input.numeroExterior, 'El número exterior'));
  assign('codigoPostal', validateCodigoPostal(input.codigoPostal));
  assign('colonia', validateRequiredText(input.colonia, 'La colonia'));
  assign('municipio', validateRequiredText(input.municipio, 'El municipio'));
  assign('estado', validateRequiredText(input.estado, 'El estado'));
  assign('pais', validateRequiredText(input.pais, 'El país'));
  assign('ocupacion', validateRequiredText(input.ocupacion, 'La ocupación'));
  assign('empresa', validateRequiredText(input.empresa, 'La empresa'));
  assign('ingresoMensual', validatePositiveNumber(input.ingresoMensual, 'El ingreso mensual'));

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

export function validateProfileForm(input: ProfileFormInput): ValidationErrors {
  const errors: ValidationErrors = {};
  const assign = (field: string, msg: string | null) => {
    if (msg) errors[field] = msg;
  };
  assign('nombre', validateRequiredName(input.nombre, 'El nombre'));
  assign('segundoNombre', validateOptionalName(input.segundoNombre, 'El segundo nombre'));
  assign('apellidoPaterno', validateRequiredName(input.apellidoPaterno, 'El apellido paterno'));
  assign('apellidoMaterno', validateRequiredName(input.apellidoMaterno, 'El apellido materno'));
  assign('correoElectronico', validateEmail(input.correoElectronico));
  assign('telefonoMovil', validatePhone10(input.telefonoMovil, true));
  assign('telefonoAlternativo', validatePhone10(input.telefonoAlternativo || '', false));
  assign('ocupacion', validateRequiredText(input.ocupacion, 'La ocupación'));
  assign('empresa', validateRequiredText(input.empresa, 'La empresa'));
  assign('ingresoMensual', validatePositiveNumber(input.ingresoMensual, 'El ingreso mensual'));
  assign('calle', validateRequiredText(input.calle, 'La calle'));
  assign('numeroExterior', validateRequiredText(input.numeroExterior, 'El número exterior'));
  assign('codigoPostal', validateCodigoPostal(input.codigoPostal));
  assign('colonia', validateRequiredText(input.colonia, 'La colonia'));
  assign('municipio', validateRequiredText(input.municipio, 'El municipio'));
  assign('estado', validateRequiredText(input.estado, 'El estado'));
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
