// A simulated swap quote (2026-11-06, the Trade journey): what paying `amount` of one asset buys of another at their
// current prices, less a fee. No order book, no execution — every balance here is simulated (CLAUDE.md §1).
export const TRADE_FEE_RATE = 0.0025;

export interface TradeQuote {
  receiveAmount: number;
  /** The value paid and the value received, in dollars. */
  payValue: number;
  receiveValue: number;
  fee: number;
  /** One unit of the paid asset, in the received one. */
  rate: number;
}

export function quoteTrade(amount: number, payPrice: number, receivePrice: number): TradeQuote | undefined {
  if (amount <= 0 || payPrice <= 0 || receivePrice <= 0) return undefined;
  const payValue = amount * payPrice;
  const fee = payValue * TRADE_FEE_RATE;
  const receiveValue = payValue - fee;
  return { receiveAmount: receiveValue / receivePrice, payValue, receiveValue, fee, rate: payPrice / receivePrice };
}
