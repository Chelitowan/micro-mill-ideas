const moneyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});

const inputFormatter = new Intl.NumberFormat('es-AR', {
  maximumFractionDigits: 2
});

export function formatMoney(value) {
  return moneyFormatter.format(Number(value) || 0);
}

export function formatPriceInput(value) {
  const number = Number(value);
  return Number.isFinite(number) ? inputFormatter.format(number) : '';
}

export function parsePriceInput(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : NaN;
  }

  const raw = String(value ?? '').trim().replace(/\s/g, '');
  if (!raw) return NaN;

  let normalized;

  if (raw.includes(',')) {
    normalized = raw.replace(/\./g, '').replace(',', '.');
  } else {
    const lastDot = raw.lastIndexOf('.');
    const decimals = lastDot === -1 ? '' : raw.slice(lastDot + 1);
    const singleDotWithDecimals = lastDot !== -1 &&
      raw.indexOf('.') === lastDot &&
      /^\d{1,2}$/.test(decimals);

    normalized = singleDotWithDecimals ? raw : raw.replace(/\./g, '');
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return NaN;
  return Number(normalized);
}
