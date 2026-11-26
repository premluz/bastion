import { useState } from 'react';
import { amountText, amountValue, pressKey, type KeypadKey } from '../../engine/amountInput';
import { resolveAssetDetail, type AssetDetail } from '../../engine/assetDetail';
import type { FlowParams } from '../../engine/stores/flowStore';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { quoteTrade } from '../../engine/tradeQuote';
import { heldAssets, tradableAssets } from '../../engine/walletAssets';

const TOKEN_DECIMALS = 6;
// What a trade settles against when the journey names only one side: the wallet's dollar stablecoin.
const SETTLEMENT_ASSET = 'usdc';

function requireAsset(id: string): AssetDetail {
  const asset = resolveAssetDetail(id);
  if (!asset) throw new Error(`Trade can't price "${id}".`);
  return asset;
}

/** The two sides a trade opens on: the asset page's Sell pays the asset, Buy receives it; else the largest holding. */
function initialSides({ assetId, side }: FlowParams): { pay: AssetDetail; receive: AssetDetail } {
  const settlement = requireAsset(SETTLEMENT_ASSET);
  const fallback = heldAssets().find((asset) => asset.id !== SETTLEMENT_ASSET) ?? settlement;
  if (!assetId || assetId === SETTLEMENT_ASSET) return { pay: fallback, receive: settlement };
  const asset = requireAsset(assetId);
  return side === 'pay' && asset.position ? { pay: asset, receive: settlement } : { pay: settlement, receive: asset };
}

// The Trade journey's state (2026-11-06): the two assets, the amount typed (always in the paid asset), and its quote.
export function useTrade(params: FlowParams) {
  // Follows the ledger: the engine reads it non-reactively, so a Confirm re-renders this only through the subscription.
  useLedgerStore((state) => state.ledger);
  const [sides, setSides] = useState(() => initialSides(params));
  const [amount, setAmount] = useState('');
  const held = sides.pay.position?.quantity ?? 0;
  const value = amountValue(amount);
  const quote = quoteTrade(value, sides.pay.price, sides.receive.price);
  // Flipping makes the received asset the paid one, so only an asset the wallet holds can flip to that side.
  const canFlip = sides.receive.position !== undefined;
  return {
    ...sides, amount, quote, held, isOver: value > held,
    payChoices: heldAssets(), receiveChoices: tradableAssets(),
    press: (key: KeypadKey) => setAmount((current) => pressKey(current, key, TOKEN_DECIMALS)),
    share: (fraction: number) => setAmount(amountText(held * fraction, TOKEN_DECIMALS)),
    canFlip,
    flip: () => { if (canFlip) { setSides({ pay: sides.receive, receive: sides.pay }); setAmount(''); } },
    pick: (side: 'pay' | 'receive', asset: AssetDetail) => {
      const other = side === 'pay' ? sides.receive : sides.pay;
      // Choosing the asset already on the other side swaps them rather than trading an asset for itself.
      if (asset.id === other.id) setSides({ pay: sides.receive, receive: sides.pay });
      else setSides({ ...sides, [side]: asset });
      if (side === 'pay') setAmount('');
    },
    tokenDecimals: TOKEN_DECIMALS,
  };
}
