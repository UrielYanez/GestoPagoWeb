const mxnFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(value?: number | string | null): string {
  const num = typeof value === 'string' ? Number(value) : value;
  if (num === undefined || num === null || Number.isNaN(num)) {
    return '$0.00';
  }
  return mxnFormatter.format(num);
}

export function formatDateTime(isoOrArray?: string | number[] | null): string {
  if (!isoOrArray) return '—';
  let date: Date;
  if (Array.isArray(isoOrArray)) {
    const [y, m, d, hh = 0, mm = 0, ss = 0] = isoOrArray;
    date = new Date(y, (m || 1) - 1, d || 1, hh, mm, ss);
  } else {
    date = new Date(isoOrArray);
  }
  if (Number.isNaN(date.getTime())) return String(isoOrArray);
  return date.toLocaleString('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function formatDateOnly(iso?: string | null): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  if (y && m && d) {
    return new Date(y, m - 1, d).toLocaleDateString('es-MX', { dateStyle: 'medium' });
  }
  return iso;
}

export function maskAccountNumber(account?: string | null): string {
  if (!account) return '—';
  if (account.length <= 4) return account;
  return `•••• ${account.slice(-4)}`;
}

export function formatThousandsInput(raw: string): string {
  if (!raw) return '';
  let cleaned = raw.replace(/[^\d.]/g, '');
  if (!cleaned) return '';

  const firstDotIndex = cleaned.indexOf('.');
  let intPart = firstDotIndex >= 0 ? cleaned.slice(0, firstDotIndex) : cleaned;
  let decPart = firstDotIndex >= 0 ? cleaned.slice(firstDotIndex + 1).replace(/\./g, '').slice(0, 2) : '';

  if (firstDotIndex >= 0 && intPart === '') {
    intPart = '0';
  }
  if (intPart.length > 1) {
    intPart = intPart.replace(/^0+(?=\d)/, '');
  }

  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (firstDotIndex >= 0) {
    return `${formattedInt}.${decPart}`;
  }
  return formattedInt;
}

export function parseFormattedNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return Number.NaN;
  if (typeof value === 'number') return value;
  const cleaned = value.replace(/,/g, '').trim();
  if (!cleaned) return Number.NaN;
  return Number(cleaned);
}
