import { describe, expect, it } from 'vitest';
import type { ComprobantePagoResponseDto, DepositoCuentaResponseDto } from '@/shared/types/api';
import { buildDepositReceiptPdf, buildTransactionReceiptPdf } from '@/shared/utils/receiptPdf';

function readPdfHeader(doc: ReturnType<typeof buildTransactionReceiptPdf>): { header: string; size: number } {
  const buf = doc.output('arraybuffer');
  const bytes = new Uint8Array(buf);
  const header = String.fromCharCode(...bytes.slice(0, 4));
  return { header, size: buf.byteLength };
}

describe('receiptPdf', () => {
  it('generates a valid non-empty PDF for an EXITOSA GiftCard transaction', () => {
    const tx: ComprobantePagoResponseDto = {
      transaccionId: 101,
      numeroCuenta: '5734100099',
      idProducto: '501',
      nombreProducto: 'Xbox Game Pass $300',
      idServicio: '201',
      nombreServicio: 'Xbox',
      idTxProveedor: '998811',
      numAutorizacion: 'AUT-123456',
      upc: 'UPC20261127001',
      idOperacionCliente: 'op-101',
      bandera: false,
      referencia: 'XBOX-REF',
      pinGiftCard: 'XBX-1111-2222-3333',
      monto: 300,
      nuevoSaldoCuenta: 700,
      codigoRespuesta: 'APROBADO',
      mensajeRespuesta: 'Operación realizada con éxito',
      estadoTransaccion: 'EXITOSA',
      fechaTransaccion: '2026-11-27T14:30:00',
      nombreTitular: 'Uriel Aguayo',
      correoTitular: 'aguayomar77@gmail.com',
      leyendaProducto: 'Canjea este código en microsoft.com/redeem antes de 90 días.',
    };

    const doc = buildTransactionReceiptPdf(tx);
    const { header, size } = readPdfHeader(doc);
    expect(header).toBe('%PDF');
    expect(size).toBeGreaterThan(1500);
  });

  it('generates a valid non-empty PDF for a RECHAZADA transaction with refund notice', () => {
    const tx: ComprobantePagoResponseDto = {
      transaccionId: 102,
      numeroCuenta: '5734100099',
      idProducto: '406',
      nombreProducto: 'Amigo Sin Límite $100',
      idServicio: '133',
      nombreServicio: 'Telcel',
      upc: 'UPC20261127002',
      bandera: true,
      telefono: '4281073036',
      monto: 100,
      nuevoSaldoCuenta: 1000,
      codigoRespuesta: 'RECHAZADO',
      mensajeRespuesta: 'El proveedor no pudo aplicar la operación.',
      estadoTransaccion: 'RECHAZADA',
      fechaTransaccion: '2026-11-27T14:35:00',
      nombreTitular: 'Uriel Aguayo',
      correoTitular: 'aguayomar77@gmail.com',
    };

    const doc = buildTransactionReceiptPdf(tx);
    const { header, size } = readPdfHeader(doc);
    expect(header).toBe('%PDF');
    expect(size).toBeGreaterThan(1500);
  });

  it('generates a valid non-empty PDF for a deposit receipt', () => {
    const dep: DepositoCuentaResponseDto = {
      id: 10,
      folio: 'DEP-20261127173000-0042',
      numeroCuenta: '5734100099',
      monto: 1500,
      saldoAnterior: 500,
      saldoNuevo: 2000,
      concepto: 'Fondeo semanal',
      realizadoPor: 'aguayomar77@gmail.com',
      origen: 'DEPOSITO_DIRECTO',
      fechaDeposito: '2026-11-27T17:30:00',
      nombreTitular: 'Uriel Aguayo',
      correoTitular: 'aguayomar77@gmail.com',
    };

    const doc = buildDepositReceiptPdf(dep);
    const { header, size } = readPdfHeader(doc);
    expect(header).toBe('%PDF');
    expect(size).toBeGreaterThan(1500);
  });
});
