import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { useFlowStore } from '../../engine/stores/flowStore';
import styles from './AssetTradeActions.module.css';

// Buying and selling an asset (2026-11-06, direct request with a reference): held, Sell beside Buy more; not held, what
// traded today beside Trade. The one accent on the page is the buy. Each opens the Trade journey on this asset (Sell pays
// it, buying receives it), simulated like every balance here (CLAUDE.md §1). Drawn in the dock beside the way back, or at
// the page's foot where the dock has no room.
export function AssetTradeActions({ assetId, isOwned, symbol, volume }: { assetId: string; isOwned: boolean; symbol: string; volume?: string | undefined }) {
  const openFlow = useFlowStore((state) => state.open);
  const buy = () => openFlow('trade', { assetId, side: 'receive' });
  return isOwned ? <>
    <Button label="Sell" variant="secondary" className={styles.button} onClick={() => openFlow('trade', { assetId, side: 'pay' })} />
    <Button label="Buy more" variant="primary" className={styles.button} onClick={buy} />
  </> : <>
    {volume ? <Text type="supporting" color="secondary" hasTabularNumbers className={styles.caption}>{volume} traded today</Text>
      : <span aria-hidden="true" />}
    <Button label={`Trade ${symbol}`} variant="primary" className={styles.button} onClick={buy} />
  </>;
}
