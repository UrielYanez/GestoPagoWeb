import { describe, expect, it } from 'vitest';
import {
  INGRESO_MENSUAL_OPTIONS,
  OCUPACION_OPTIONS,
  SEXO_OPTIONS,
  formatIngresoMensualRange,
  isBlank,
  resolveIngresoMensualRangeId,
  sanitizePayload,
  stripEmptyOptionals,
  validateBirthDateAdult,
  validateCodigoPostal,
  validateCurp,
  validateDepositAmount,
  validateEmail,
  validatePassword,
  validatePaymentInput,
  validatePhone10,
  validatePositiveNumber,
  validatePriceRange,
  validateRegisterField,
  validateRequiredName,
  validateRfc,
  type RegisterFormInput,
} from '@/core/validation/validators';
import { formatThousandsInput, parseFormattedNumber } from '@/shared/utils/format';

describe('Validadores 1:1 contra DTOs del backend', () => {
  it('valida CURP, RFC, CP y teléfonos con formato exacto', () => {
    expect(validateCurp('YAAU050714HGTXGRA1')).toBeNull();
    expect(validateCurp('CURP_INVALIDA')).not.toBeNull();

    expect(validateRfc('YAAU050714BB2')).toBeNull();
    expect(validateRfc('123')).not.toBeNull();

    expect(validateCodigoPostal('01000')).toBeNull();
    expect(validateCodigoPostal('0100')).not.toBeNull();

    expect(validatePhone10('4281073036', true)).toBeNull();
    expect(validatePhone10('12345', true)).not.toBeNull();
    expect(validatePhone10('', false)).toBeNull();
  });

  it('valida contraseña fuerte, correo y mayoría de edad', () => {
    expect(validateEmail('aguayomar77@outlook.com')).toBeNull();
    expect(validateEmail('invalido')).not.toBeNull();

    expect(validatePassword('Linux_123')).toBeNull();
    expect(validatePassword('simple123')).not.toBeNull();

    expect(validateBirthDateAdult('2005-07-14')).toBeNull();
    expect(validateBirthDateAdult('2020-01-01')).not.toBeNull();
  });

  it('valida rango de depósito y campos de pago', () => {
    expect(validateDepositAmount(500)).toBeNull();
    expect(validateDepositAmount(0.5)).not.toBeNull();
    expect(validateDepositAmount(60000)).not.toBeNull();

    const errRecarga = validatePaymentInput({
      numeroCuenta: '5734100099',
      tipoOperacion: 'RECARGA',
      esMontoVariable: false,
      precioCatalogo: 100,
      montoIngresado: '',
      telefono: '123',
      referencia: '',
    });
    expect(errRecarga.telefono).toBeTruthy();

    const errServicio = validatePaymentInput({
      numeroCuenta: '5734100099',
      tipoOperacion: 'PAGO_SERVICIO',
      esMontoVariable: true,
      precioCatalogo: 0,
      montoIngresado: '150',
      telefono: '',
      referencia: '',
    });
    expect(errServicio.referencia).toBeTruthy();
  });

  it('limpia campos opcionales vacíos con stripEmptyOptionals', () => {
    const cleaned = stripEmptyOptionals({
      nombre: '  Uriel  ',
      segundoNombre: '   ',
      numeroInterior: '',
      ingresoMensual: 15000,
    });
    expect(cleaned).toEqual({
      nombre: 'Uriel',
      ingresoMensual: 15000,
    });
  });

  it('bloquea cadenas con puros espacios y valida rangos de precios', () => {
    expect(isBlank('   ')).toBe(true);
    expect(validateRequiredName('   ', 'El nombre')).not.toBeNull();
    expect(validateDepositAmount('   ')).not.toBeNull();
    expect(validatePriceRange('200', '100')).not.toBeNull();
    expect(validatePriceRange('50', '200')).toBeNull();

    const sanitized = sanitizePayload({
      nombre: '  Omar  ',
      calle: '   ',
      password: '  Linux_123  ',
    });
    expect(sanitized).toEqual({
      nombre: 'Omar',
      calle: '',
      password: '  Linux_123  ',
    });
  });

  it('formatea miles con comas conservando decimales opcionales y mantiene solo 4 opciones de sexo', () => {
    expect(SEXO_OPTIONS.map((o) => o.id)).toEqual([
      'MASCULINO',
      'FEMENINO',
      'OTRO',
      'PREFIERO_NO_DECIRLO',
    ]);

    expect(formatThousandsInput('10000')).toBe('10,000');
    expect(formatThousandsInput('1250000.75')).toBe('1,250,000.75');
    expect(formatThousandsInput('10000.')).toBe('10,000.');
    expect(formatThousandsInput('.5')).toBe('0.5');
    expect(parseFormattedNumber('1,250,000.75')).toBe(1250000.75);
    expect(validatePositiveNumber('15,500.50', 'El ingreso mensual')).toBeNull();
    expect(validatePositiveNumber('0.00', 'El ingreso mensual')).not.toBeNull();
  });

  it('valida nombre mínimo 3 caracteres en tiempo real y catálogos de ocupación/ingreso coherentes', () => {
    expect(validateRequiredName('Al', 'El nombre')).toContain('mínimo 3 caracteres');
    expect(validateRequiredName('Ana', 'El nombre')).toBeNull();

    const baseForm = {
      nombre: 'Al',
      apellidoPaterno: 'López',
      apellidoMaterno: 'Pérez',
      fechaNacimiento: '1998-04-10',
      curp: 'MELC980410',
      rfc: '',
      sexo: 'MASCULINO',
      nacionalidad: 'MEXICANA',
      estadoCivil: 'SOLTERO',
      correoElectronico: 'ana@gmail.com',
      password: 'Password1!',
      confirmPassword: 'Password1!',
      telefonoMovil: '5512345678',
      calle: 'Reforma',
      numeroExterior: '10',
      codigoPostal: '03100',
      colonia: 'Del Valle',
      municipio: 'Benito Juárez',
      estado: 'CDMX',
      pais: 'MEXICO',
      ocupacion: 'Estudiante',
      empresa: 'UNAM',
      ingresoMensual: '15000',
    } as RegisterFormInput;

    expect(validateRegisterField('nombre', baseForm)).toContain('mínimo 3');
    expect(validateRegisterField('nombre', { ...baseForm, nombre: 'Ana' })).toBeNull();
    expect(validateRegisterField('curp', baseForm)).toContain('10/18');

    expect(OCUPACION_OPTIONS.length).toBeGreaterThanOrEqual(10);
    for (let i = 1; i < INGRESO_MENSUAL_OPTIONS.length; i++) {
      expect(INGRESO_MENSUAL_OPTIONS[i].min).toBeGreaterThan(
        INGRESO_MENSUAL_OPTIONS[i - 1].max ?? 0
      );
    }
    expect(resolveIngresoMensualRangeId(15000)).toBe('15000');
    expect(resolveIngresoMensualRangeId(42500)).toBe('42500');
    expect(formatIngresoMensualRange(65000)).toBe('$50,001 a $80,000 MXN');
  });
});
