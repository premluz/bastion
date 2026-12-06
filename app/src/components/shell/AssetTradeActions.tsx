import { Button } from '@astryxdesign/core/Button';
import { ArrowDownTrayIcon, ArrowsRightLeftIcon, ArrowUpTrayIcon, MinusCircleIcon, PlusCircleIcon } from '@heroicons/react/24/outline';
import { useFlowStore, type FlowKind, type FlowParams } from '../../engine/stores/flowStore';
import type { DockMenuAction } from './dockContext';
import styles from './AssetTradeActions.module.css';

/** A held asset's moves, all in its + (2026-12-02, direct feedback: out of the row under the position, into the +;
 *  2026-12-03, direct feedback: Buy more and Sell too, the dock keeping only the way back and the +).
 *  Buy more and Swap/Sell open Trade on this asset; Send and Receive open their journey on it. */
export function assetMenuActions(assetId: string, openFlow: (flow: FlowKind, params?: FlowParams) => void): readonly DockMenuAction[] {
  return [
    { id: 'buy', label: 'Buy more', icon: PlusCircleIcon, onSelect: () => openFlow('trade', { assetId, side: 'receive' }) },
    { id: 'sell', label: 'Sell', icon: MinusCircleIcon, onSelect: () => openFlow('trade', { assetId, side: 'pay' }) },
    { id: 'send', label: 'Send', icon: ArrowUpTrayIcon, onSelect: () => openFlow('send', { assetId }) },
    { id: 'receive', label: 'Receive', icon: ArrowDownTrayIcon, onSelect: () => openFlow('receive', { assetId }) },
    { id: 'swap', label: 'Swap', icon: ArrowsRightLeftIcon, onSelect: () => openFlow('trade', { assetId, side: 'pay' }) },
  ];
}

// Buying an asset not held (2026-11-06, direct request with a reference): Trade alone (2026-11-09, direct request: no
// "traded today" caption beside it); a held asset's Buy more and Sell live in its + (assetMenuActions). It opens the Trade
// journey receiving this asset, simulated like every balance here (CLAUDE.md §1). Drawn in the dock beside the way back,
// or at the page's foot where the dock has no room.
export function AssetTradeActions({ assetId, symbol }: { assetId: string; symbol: string }) {
  const openFlow = useFlowStore((state) => state.open);
  return <Button label={`Trade ${symbol}`} variant="primary" className={styles.button} onClick={() => openFlow('trade', { assetId, side: 'receive' })} />;
}
