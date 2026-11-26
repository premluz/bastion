// Made-up card data (2026-09-15) — no real card-issuing concept exists in
// the universe seed; authored placeholders, same posture as
// moneyHistoryData.ts/moneySummary.ts. lastFourDigits is a fixed mock
// value, not a real card number fragment.
export interface WalletCard {
  id: string;
  name: string;
  lastFourDigits: string;
  cashbackPercent: number;
  network: 'Visa' | 'Mastercard';
  /** The Money account the card spends from (2026-11-24, Money brief). */
  spendsFrom: string;
  // Card art photo (2026-10-06), served from app/public/images.
  image?: string;
}

export const WALLET_CARDS: WalletCard[] = [
  { id: 'card-metal', name: 'Metal card', lastFourDigits: '4283', cashbackPercent: 3, network: 'Visa', spendsFrom: 'USDC', image: '/images/card01.jpg' },
  { id: 'card-virtual', name: 'Virtual card', lastFourDigits: '7710', cashbackPercent: 1, network: 'Visa', spendsFrom: 'USD', image: '/images/card02.jpg' },
  // Third card added 2026-09-16 so the deck has a real 3-layer stack
  // matching the reference — the spec's own "if there are only two
  // cards, avoid a fake third-card layer" rule means the layer has to
  // come from real data, never a synthesised filler in the renderer.
  { id: 'card-travel', name: 'Travel card', lastFourDigits: '5192', cashbackPercent: 2, network: 'Mastercard', spendsFrom: 'USDT', image: '/images/card031.jpg' },
];

/** The card Money shows (2026-11-24, Money brief: one card, no deck). */
export const MONEY_CARD: WalletCard = (() => {
  const card = WALLET_CARDS[0];
  if (!card) throw new Error('cardData: WALLET_CARDS is empty, so Money has no card to show.');
  return card;
})();
