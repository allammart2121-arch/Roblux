export function formatThousands(value) {
  const num = Number(value) || 0;
  const isNeg = num < 0;
  const abs = Math.abs(Math.round(num));
  const formatted = String(abs).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return isNeg ? `-${formatted}` : formatted;
}

export function formatBsNumber(value, { alwaysDecimals = false } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return alwaysDecimals ? '0,00' : '0';
  const rounded = Number(num.toFixed(2));
  const isNeg = rounded < 0;
  const abs = Math.abs(rounded);
  const hasDecimals = !Number.isInteger(abs);
  const fixedStr = (hasDecimals || alwaysDecimals) ? abs.toFixed(2) : String(Math.round(abs));
  const [intPart, decPart] = fixedStr.split('.');
  const withDots = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const signed = isNeg ? `-${withDots}` : withDots;
  return decPart !== undefined ? `${signed},${decPart}` : signed;
}

export function formatBs(value, options) {
  return `${formatBsNumber(value, options)} Bs`;
}

export function getProductPriceBs(product, fallbackRate = 792) {
  const fixedBs = parseFloat(product?.priceBs);
  if (!isNaN(fixedBs) && fixedBs > 0) {
    return Number(fixedBs.toFixed(2));
  }
  const rate = parseFloat(fallbackRate) || 792;
  const base = parseFloat(product?.price) || 0;
  return Number((base * rate).toFixed(2));
}
