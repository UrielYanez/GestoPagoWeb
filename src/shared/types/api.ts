export interface ApiResponse<T> {
  exito: boolean;
  mensaje: string;
  datos: T;
  codigoEstado: number;
  marcaTiempo: string | number[];
}

export interface PaginatedResponse<T> {
  contenido: T[];
  paginaActual: number;
  tamanoPagina: number;
  totalElementos: number;
  totalPaginas: number;
  esPrimera: boolean;
  esUltima: boolean;
}

export type RolUsuario = 'CLIENTE' | 'ADMIN';

export interface LoginResponseDto {
  token?: string;
  tipo?: string;
  correo: string;
  expiraEn?: number;
  sessionId?: string;
  plataforma?: string;
  clienteId?: number;
  nombreCliente?: string;
  numeroCuentaPrincipal?: string;
  saldoDisponible?: number;
  requiere2fa?: boolean;
  challengeToken?: string;
  totpConfigurado?: boolean;
  otpAuthUri?: string;
  secretManual?: string;
  rol?: RolUsuario;
}

export interface CuentaResponseDto {
  id: number;
  numeroCuenta: string;
  saldo: number;
  estatus: 'ACTIVA' | 'INACTIVA' | 'BLOQUEADA';
  clienteId: number;
  nombreCliente: string;
}

export interface ClienteResponseDto {
  id: number;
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
  telefonoMovil: string;
  telefonoAlternativo?: string;
  ocupacion: string;
  empresa: string;
  ingresoMensual: number;
  activo: boolean;
  calle: string;
  numeroExterior: string;
  numeroInterior?: string;
  colonia: string;
  municipio: string;
  estado: string;
  codigoPostal: string;
  cuentas?: CuentaResponseDto[];
}

export interface ColoniaOptionDto {
  nombre: string;
  tipo: string;
}

export interface CodigoPostalResponseDto {
  codigoPostal: string;
  estado: string;
  municipio: string;
  ciudad?: string;
  colonias: ColoniaOptionDto[];
}

export type ProductStatus = 'ACTIVE' | 'INACTIVE';

export interface CatProductJsonDto {
  idProducto: string;
  idServicio: string;
  servicio: string;
  producto: string;
  precio?: number;
  idCatTipoServicio: string;
  nombreCategoria: string;
  tipoFront: string;
  tipoOperacionSugerido: 'RECARGA' | 'GIFTCARD' | 'PAGO_SERVICIO' | 'COMPRA_PIN';
  hasDigitoVerificador?: boolean;
  showAyuda?: boolean;
  tipoReferencia?: string;
  legend?: string;
  status: ProductStatus;
  imagenUrl?: string;
  imagenAyudaUrl?: string;
  etiquetaReferencia?: string;
  esMontoVariable?: boolean;
}

export interface CatalogoFiltrosResponseDto {
  categorias: Array<{ idCatTipoServicio: string; nombre: string; total: number }>;
  proveedores: Array<{ idServicio: string; nombre: string; total: number }>;
  tiposOperacion: string[];
  precioMinimo: number;
  precioMaximo: number;
}

export interface ComprobantePagoResponseDto {
  transaccionId: number;
  numeroCuenta: string;
  idProducto: string;
  nombreProducto?: string;
  idServicio: string;
  nombreServicio?: string;
  idTxProveedor?: string;
  numAutorizacion?: string;
  upc: string;
  idOperacionCliente?: string;
  bandera: boolean;
  telefono?: string;
  referencia?: string;
  pinGiftCard?: string;
  monto: number;
  nuevoSaldoCuenta?: number;
  codigoRespuesta?: string;
  mensajeRespuesta?: string;
  estadoTransaccion: 'EN_PROCESO' | 'EXITOSA' | 'RECHAZADA' | 'PENDIENTE_CONCILIACION';
  fechaTransaccion: string;
  correoTitular?: string;
  nombreTitular?: string;
  leyendaProducto?: string;
}

export interface ResultadoItemCarritoDto {
  idProducto: string;
  nombreProducto: string;
  nombreServicio: string;
  indiceUnidad: number;
  monto: number;
  estado: 'EXITOSA' | 'RECHAZADA' | 'PENDIENTE_CONCILIACION';
  upc?: string;
  numAutorizacion?: string;
  pinGiftCard?: string;
  mensaje: string;
  reembolsado: boolean;
  leyendaProducto?: string;
}

export interface ResultadoCarritoPagoResponseDto {
  numeroCuenta: string;
  totalSolicitados: number;
  totalExitosos: number;
  totalRechazados: number;
  totalPendientes: number;
  montoCobrado: number;
  montoReembolsado: number;
  nuevoSaldoCuenta: number;
  resultados: ResultadoItemCarritoDto[];
}

export interface CarritoItemResponseDto {
  product: CatProductJsonDto;
  quantity: number;
  selected: boolean;
  montoVariable?: string;
}

export interface CarritoResponseDto {
  items: CarritoItemResponseDto[];
  totalItemsCount: number;
  totalUnitsCount: number;
  selectedUnitsCount: number;
  selectedTotal: number;
}

export interface UsuarioResponseDto {
  id: number;
  clienteId?: number;
  correo: string;
  rol: RolUsuario;
  activo: boolean;
  bloqueado?: boolean;
  totpHabilitado?: boolean;
  sesionActiva?: boolean;
  plataformaActiva?: string;
  intentosFallidosAuth?: number;
  fechaInicioSesion?: string;
  bloqueadoHasta?: string;
  fechaCreacion?: string;
  fechaActualizacion?: string;
}

export interface AdminResumenResponseDto {
  totalClientes: number;
  clientesActivos: number;
  clientesInactivos?: number;
  totalUsuarios: number;
  usuariosActivos?: number;
  usuariosBloqueados?: number;
  sesionesActivas?: number;
  totalAdmins: number;
  totalCuentas: number;
  cuentasActivas?: number;
  cuentasBloqueadas?: number;
  cuentasInactivas?: number;
  saldoGlobalCuentas: number;
  totalTransacciones: number;
  transaccionesExitosas: number;
  transaccionesRechazadas: number;
  transaccionesPendientes: number;
  montoTotalTransaccionesExitosas?: number;
  totalDepositos?: number;
  montoTotalDepositos?: number;
  totalProductos: number;
  productosActivos?: number;
  productosInactivos?: number;
  catalogoDisponible: boolean;
}

export interface DepositoCuentaResponseDto {
  id: number;
  folio: string;
  numeroCuenta: string;
  monto: number;
  saldoAnterior: number;
  saldoNuevo: number;
  concepto?: string;
  realizadoPor?: string;
  origen: string;
  fechaDeposito: string;
  nombreTitular?: string;
  correoTitular?: string;
}

export interface HistorialDepositosRequestDto {
  numeroCuenta?: string;
  montoMin?: number;
  montoMax?: number;
  fechaInicio?: string;
  fechaFin?: string;
  busqueda?: string;
  ordenarPor?: 'FECHA_DESC' | 'FECHA_ASC' | 'MONTO_DESC' | 'MONTO_ASC';
  page?: number;
  size?: number;
}

export interface HistorialDepositosResponseDto {
  pagina: PaginatedResponse<DepositoCuentaResponseDto>;
  totalDepositado: number;
  totalOperaciones: number;
  promedioDeposito: number;
}
