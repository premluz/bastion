import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { groupAmount } from '../../engine/amountInput';
import type { AssetDetail } from '../../engine/assetDetail';
import { AssetLogo } from '../nodes/AssetLogo';
import styles from './TradeFlow.module.css';

export interface TradeSideCardProps {
  label: 'You pay' | 'You receive';
  asset: AssetDetail;
  amount: string;
  /** The line under the amount: the balance paid from, or what the received amount is worth. */
  caption: string;
  isActive: boolean;
  onPickAsset: () => void;
}

// One side of a trade (2026-11-06, after the references'): what is paid or received, its amount, and the asset as a pill
// that opens the picker. The side being typed into carries the focus ring.
export function TradeSideCard({ label, asset, amount, caption, isActive, onPickAsset }: TradeSideCardProps) {
  return <section className={styles.side} data-active={isActive} aria-label={label}>
    <Text type="supporting" color="secondary">{label}</Text>
    <div className={styles.sideRow}>
      <output className={styles.sideAmount} data-empty={amount === ''}>{amount === '' ? '0' : groupAmount(amount)}</output>
      <Button label={asset.symbol} variant="secondary" className={styles.assetPill} onClick={onPickAsset}
        icon={<AssetLogo id={asset.id} size="compact" />} endContent={<Icon icon={ChevronDownIcon} size="sm" />} />
    </div>
    <Text type="supporting" color="secondary" hasTabularNumbers className={styles.sideCaption}>{caption}</Text>
  </section>;
}
