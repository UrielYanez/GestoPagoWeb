import { jsPDF } from 'jspdf';
import type { ComprobantePagoResponseDto, DepositoCuentaResponseDto } from '@/shared/types/api';
import { formatCurrency, formatDateTime } from '@/shared/utils/format';

export type ReceiptPdfData = Partial<ComprobantePagoResponseDto> &
  Pick<ComprobantePagoResponseDto, 'monto' | 'estadoTransaccion'>;

function sanitizeFilePart(value: string | undefined | null, fallback: string): string {
  const clean = (value || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return clean || fallback;
}

function getEstadoPalette(estado?: string): {
  label: string;
  bg: [number, number, number];
  fg: [number, number, number];
  border: [number, number, number];
} {
  switch (estado) {
    case 'EXITOSA':
      return {
        label: 'APROBADA',
        bg: [236, 253, 245],
        fg: [4, 120, 87],
        border: [110, 231, 183],
      };
    case 'RECHAZADA':
      return {
        label: 'RECHAZADA (REEMBOLSADA)',
        bg: [254, 242, 242],
        fg: [185, 28, 28],
        border: [252, 165, 165],
      };
    case 'PENDIENTE_CONCILIACION':
      return {
        label: 'PENDIENTE DE CONCILIACIÓN',
        bg: [255, 251, 235],
        fg: [180, 83, 9],
        border: [252, 211, 77],
      };
    default:
      return {
        label: estado || 'EN PROCESO',
        bg: [243, 244, 246],
        fg: [55, 65, 81],
        border: [209, 213, 219],
      };
  }
}

export function buildTransactionReceiptPdf(tx: ReceiptPdfData): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentW = pageWidth - marginX * 2;
  const palette = getEstadoPalette(tx.estadoTransaccion);

  doc.setFillColor(43, 45, 49);
  doc.rect(0, 0, pageWidth, 30, 'F');

  doc.setFillColor(255, 201, 60);
  doc.rect(0, 30, pageWidth, 2.2, 'F');

  doc.setFillColor(255, 201, 60);
  doc.roundedRect(marginX, 7.5, 13, 13, 2.5, 2.5, 'F');
  doc.setTextColor(43, 45, 49);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('GP', marginX + 6.5, 15.8, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.text('GestoPago', marginX + 17, 13.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(217, 218, 220);
  doc.text('Comprobante Digital de Operación', marginX + 17, 19.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 201, 60);
  doc.text(`FOLIO UPC: ${tx.upc || 'PENDIENTE'}`, pageWidth - marginX, 13, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(217, 218, 220);
  doc.text(formatDateTime(tx.fechaTransaccion), pageWidth - marginX, 19, { align: 'right' });

  let y = 40;

  doc.setFillColor(248, 249, 250);
  doc.setDrawColor(217, 218, 220);
  doc.roundedRect(marginX, y, contentW, 28, 3, 3, 'FD');

  doc.setTextColor(107, 114, 128);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text((tx.nombreServicio || 'SERVICIO GESTOPAGO').toUpperCase(), marginX + 5, y + 7);

  doc.setTextColor(43, 45, 49);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  const productLines = doc.splitTextToSize(tx.nombreProducto || `Producto #${tx.idProducto || 'N/A'}`, contentW * 0.56);
  doc.text(productLines.slice(0, 2), marginX + 5, y + 13.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  const tipoLabel = tx.bandera === true ? 'Recarga telefónica' : 'Pago de servicio / Gift Card';
  doc.text(tipoLabel, marginX + 5, y + 23.5);

  doc.setTextColor(43, 45, 49);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(formatCurrency(tx.monto), pageWidth - marginX - 5, y + 12.5, { align: 'right' });

  doc.setFillColor(...palette.bg);
  doc.setDrawColor(...palette.border);
  const badgeW = Math.min(72, Math.max(36, palette.label.length * 2.15 + 8));
  doc.roundedRect(pageWidth - marginX - 5 - badgeW, y + 16.5, badgeW, 7, 2, 2, 'FD');
  doc.setTextColor(...palette.fg);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text(palette.label, pageWidth - marginX - 5 - badgeW / 2, y + 21.1, { align: 'center' });

  y += 34;

  if (tx.pinGiftCard) {
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(255, 201, 60);
    doc.roundedRect(marginX, y, contentW, 20, 3, 3, 'FD');
    doc.setTextColor(146, 64, 14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('CÓDIGO / PIN DE ACTIVACIÓN (GIFT CARD)', marginX + 5, y + 6.5);
    doc.setTextColor(43, 45, 49);
    doc.setFont('courier', 'bold');
    doc.setFontSize(12);
    doc.text(tx.pinGiftCard, marginX + 5, y + 14.5);
    y += 26;
  }

  if (tx.estadoTransaccion === 'RECHAZADA') {
    const reasonText = tx.mensajeRespuesta || 'La operación fue declinada por el proveedor.';
    const wrappedReason = doc.splitTextToSize(reasonText, contentW - 10);
    const boxH = 18 + wrappedReason.length * 4.5;
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(252, 165, 165);
    doc.roundedRect(marginX, y, contentW, boxH, 3, 3, 'FD');

    doc.setTextColor(185, 28, 28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('Motivo del rechazo y confirmación de reembolso', marginX + 5, y + 6.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(127, 29, 29);
    doc.text(wrappedReason, marginX + 5, y + 12);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(4, 120, 87);
    doc.text(
      `Importe reintegrado automáticamente a la cuenta origen: ${formatCurrency(tx.monto)}`,
      marginX + 5,
      y + 13.5 + wrappedReason.length * 4.5
    );
    y += boxH + 6;
  }

  doc.setTextColor(43, 45, 49);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Detalle completo de la operación', marginX, y + 3);
  y += 6;

  const rows: Array<[string, string]> = [
    ['Titular de la cuenta', tx.nombreTitular || 'Titular GestoPago'],
    ['Correo del titular', tx.correoTitular || '—'],
    ['Cuenta origen', tx.numeroCuenta || '—'],
    ['Saldo posterior en cuenta', tx.nuevoSaldoCuenta !== undefined ? formatCurrency(tx.nuevoSaldoCuenta) : '—'],
    ['Servicio / Compañía', `${tx.nombreServicio || '—'}${tx.idServicio ? ` (ID ${tx.idServicio})` : ''}`],
    ['Producto', `${tx.nombreProducto || '—'}${tx.idProducto ? ` (ID ${tx.idProducto})` : ''}`],
  ];

  if (tx.telefono) {
    rows.push(['Teléfono destino', tx.telefono]);
  }
  if (tx.referencia) {
    rows.push(['Referencia / Recibo', tx.referencia]);
  }

  rows.push(
    ['Número de autorización', tx.numAutorizacion || 'No asignado'],
    ['ID Transacción Proveedor', tx.idTxProveedor || '—'],
    ['Código único (UPC)', tx.upc || '—'],
    ['Código de respuesta', tx.codigoRespuesta || '—'],
    ['ID Operación Cliente', tx.idOperacionCliente || '—'],
    ['Registro interno', tx.transaccionId !== undefined && tx.transaccionId > 0 ? `#${tx.transaccionId}` : '—']
  );

  doc.setDrawColor(217, 218, 220);
  const rowH = 7.5;
  const labelColW = 58;

  rows.forEach(([label, val], index) => {
    const rowY = y + index * rowH;
    if (index % 2 === 0) {
      doc.setFillColor(248, 249, 250);
    } else {
      doc.setFillColor(255, 255, 255);
    }
    doc.rect(marginX, rowY, contentW, rowH, 'F');
    doc.line(marginX, rowY + rowH, pageWidth - marginX, rowY + rowH);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(75, 85, 99);
    doc.text(label, marginX + 3, rowY + 5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(17, 24, 39);
    const valLines = doc.splitTextToSize(val, contentW - labelColW - 6);
    doc.text(valLines[0] || '—', marginX + labelColW, rowY + 5);
  });

  doc.rect(marginX, y, contentW, rows.length * rowH, 'S');
  y += rows.length * rowH + 7;

  if (tx.estadoTransaccion !== 'RECHAZADA' && tx.mensajeRespuesta) {
    const msgLines = doc.splitTextToSize(tx.mensajeRespuesta, contentW - 10);
    const msgH = 11 + msgLines.length * 4.5;
    if (y + msgH > pageHeight - 25) {
      doc.addPage();
      y = 20;
    }
    doc.setFillColor(243, 244, 246);
    doc.setDrawColor(217, 218, 220);
    doc.roundedRect(marginX, y, contentW, msgH, 2.5, 2.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(75, 85, 99);
    doc.text('Mensaje de respuesta:', marginX + 4, y + 5.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(31, 41, 55);
    doc.text(msgLines, marginX + 4, y + 10.5);
    y += msgH + 5;
  }

  if (tx.leyendaProducto && tx.leyendaProducto.trim()) {
    const legendLines = doc.splitTextToSize(tx.leyendaProducto.trim(), contentW - 10);
    const legendH = 11 + legendLines.length * 4.2;
    if (y + legendH > pageHeight - 25) {
      doc.addPage();
      y = 20;
    }
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(252, 211, 77);
    doc.roundedRect(marginX, y, contentW, legendH, 2.5, 2.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(146, 64, 14);
    doc.text('Leyenda e instrucciones del producto:', marginX + 4, y + 5.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(43, 45, 49);
    doc.text(legendLines, marginX + 4, y + 10.5);
  }

  doc.setDrawColor(217, 218, 220);
  doc.line(marginX, pageHeight - 20, pageWidth - marginX, pageHeight - 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(107, 114, 128);
  doc.text(
    `Emitido digitalmente por GestoPago el ${formatDateTime(new Date().toISOString())}.`,
    marginX,
    pageHeight - 14.5
  );
  doc.text(
    'Este documento refleja el estado registrado de la operación en plataforma y con el proveedor.',
    marginX,
    pageHeight - 10
  );

  return doc;
}

export function downloadTransactionReceiptPdf(tx: ReceiptPdfData): string {
  const folio = sanitizeFilePart(tx.upc || String(tx.transaccionId || ''), 'operacion');
  const filename = `Comprobante_GestoPago_${folio}.pdf`;
  const doc = buildTransactionReceiptPdf(tx);
  doc.save(filename);
  return filename;
}

export function buildDepositReceiptPdf(dep: DepositoCuentaResponseDto): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentW = pageWidth - marginX * 2;

  doc.setFillColor(43, 45, 49);
  doc.rect(0, 0, pageWidth, 30, 'F');
  doc.setFillColor(255, 201, 60);
  doc.rect(0, 30, pageWidth, 2.2, 'F');

  doc.setFillColor(255, 201, 60);
  doc.roundedRect(marginX, 7.5, 13, 13, 2.5, 2.5, 'F');
  doc.setTextColor(43, 45, 49);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('GP', marginX + 6.5, 15.8, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.text('GestoPago', marginX + 17, 13.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(217, 218, 220);
  doc.text('Comprobante de Depósito de Saldo', marginX + 17, 19.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 201, 60);
  doc.text(`FOLIO: ${dep.folio}`, pageWidth - marginX, 13, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(217, 218, 220);
  doc.text(formatDateTime(dep.fechaDeposito), pageWidth - marginX, 19, { align: 'right' });

  let y = 40;
  doc.setFillColor(248, 249, 250);
  doc.setDrawColor(217, 218, 220);
  doc.roundedRect(marginX, y, contentW, 28, 3, 3, 'FD');

  doc.setTextColor(107, 114, 128);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('ABONO A CUENTA', marginX + 5, y + 7);

  doc.setTextColor(43, 45, 49);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text(`Cuenta ${dep.numeroCuenta}`, marginX + 5, y + 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text(dep.concepto || 'Depósito de saldo', marginX + 5, y + 23);

  doc.setTextColor(4, 120, 87);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(`+${formatCurrency(dep.monto)}`, pageWidth - marginX - 5, y + 12.5, { align: 'right' });

  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(110, 231, 183);
  doc.roundedRect(pageWidth - marginX - 45, y + 16.5, 40, 7, 2, 2, 'FD');
  doc.setTextColor(4, 120, 87);
  doc.setFontSize(7.5);
  doc.text('APLICADO', pageWidth - marginX - 25, y + 21.1, { align: 'center' });

  y += 36;
  doc.setTextColor(43, 45, 49);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Detalle del movimiento', marginX, y + 3);
  y += 6;

  const rows: Array<[string, string]> = [
    ['Folio de depósito', dep.folio],
    ['Titular de la cuenta', dep.nombreTitular || 'Titular GestoPago'],
    ['Correo del titular', dep.correoTitular || '—'],
    ['Cuenta abonada', dep.numeroCuenta],
    ['Saldo anterior', formatCurrency(dep.saldoAnterior)],
    ['Monto depositado', formatCurrency(dep.monto)],
    ['Saldo nuevo', formatCurrency(dep.saldoNuevo)],
    ['Concepto', dep.concepto || 'Depósito de saldo'],
    ['Origen del movimiento', dep.origen === 'DEPOSITO_ADMIN' ? 'Abono administrativo' : 'Depósito directo'],
    ['Realizado por', dep.realizadoPor || dep.correoTitular || '—'],
    ['Fecha y hora', formatDateTime(dep.fechaDeposito)],
  ];

  doc.setDrawColor(217, 218, 220);
  const rowH = 8;
  const labelColW = 58;

  rows.forEach(([label, val], index) => {
    const rowY = y + index * rowH;
    doc.setFillColor(index % 2 === 0 ? 248 : 255, index % 2 === 0 ? 249 : 255, index % 2 === 0 ? 250 : 255);
    doc.rect(marginX, rowY, contentW, rowH, 'F');
    doc.line(marginX, rowY + rowH, pageWidth - marginX, rowY + rowH);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(75, 85, 99);
    doc.text(label, marginX + 3, rowY + 5.2);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(17, 24, 39);
    const valLines = doc.splitTextToSize(val, contentW - labelColW - 6);
    doc.text(valLines[0] || '—', marginX + labelColW, rowY + 5.2);
  });

  doc.rect(marginX, y, contentW, rows.length * rowH, 'S');

  doc.setDrawColor(217, 218, 220);
  doc.line(marginX, pageHeight - 20, pageWidth - marginX, pageHeight - 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(107, 114, 128);
  doc.text(
    `Emitido digitalmente por GestoPago el ${formatDateTime(new Date().toISOString())}.`,
    marginX,
    pageHeight - 14.5
  );
  doc.text(
    'Este comprobante respalda el abono de saldo registrado en tu cuenta.',
    marginX,
    pageHeight - 10
  );

  return doc;
}

export function downloadDepositReceiptPdf(dep: DepositoCuentaResponseDto): string {
  const folio = sanitizeFilePart(dep.folio, 'deposito');
  const filename = `Comprobante_Deposito_${folio}.pdf`;
  const doc = buildDepositReceiptPdf(dep);
  doc.save(filename);
  return filename;
}
