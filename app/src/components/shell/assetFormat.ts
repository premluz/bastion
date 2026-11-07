// Money on the asset page (2026-11-06): two decimals for anything worth a dollar or more, and enough significant digits
// for the sub-cent tokens Explore lists ($0.0068), which two decimals would round to nothing.
const SMALL_PRICE_DIGITS = 3;

export function formatUsd(value: number, { signed = false }: { signed?: boolean } = {}): string {
  const magnitude = Math.abs(value);
  const digits = magnitude !== 0 && magnitude < 1
    ? { maximumSignificantDigits: SMALL_PRICE_DIGITS }
    : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  const sign = value < 0 ? '−' : signed && value > 0 ? '+' : '';
  return `${sign}$${magnitude.toLocaleString('en-US', digits)}`;
}

export function formatQuantity(quantity: number, symbol: string): string {
  return `${quantity.toLocaleString('en-US', { maximumFractionDigits: 6 })} ${symbol}`;
}
