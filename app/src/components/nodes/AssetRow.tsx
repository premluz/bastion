import { Item } from '@astryxdesign/core/Item';
import { Text } from '@astryxdesign/core/Text';
import { SubtleMoney } from '../trail/SubtleMoney';
import { CoinLogo } from './CoinLogo';
import { TrendDelta } from './TrendDelta';
import type { AssetRowProps } from '../../contracts/props/asset-row';
import styles from './ExploreComponents.module.css';

export function AssetRow(props: AssetRowProps) {
  const owned = props.variant === 'owned';
  const metadata = [props.marketCap && `${props.marketCap} cap`, props.volume && `${props.volume} vol`].filter(Boolean).join(' · ');
  const item = <Item density="balanced" href={props.href} data-asset-id={props.entityId} data-explore-link={props.href}
    isSelected={props.selected} className={styles.row}
    startContent={<span className={styles.accessory}><CoinLogo entityId={props.entityId} label={props.symbol} /></span>}
    label={<span className={styles.identity}>
      <span className={styles.name}><Text weight="medium">{owned ? props.symbol : props.name}</Text>
        {props.badge && <span className={props.badgeTone === 'risk' ? `${styles.badge} ${styles.badgeRisk}` : styles.badge}>{props.badge}</span>}</span>
      {owned ? <TrendDelta value={props.deltaPercent} /> : <Text type="supporting" color="secondary">{metadata}</Text>}
    </span>}
    endContent={<span className={styles.values}><Text weight="medium" hasTabularNumbers><SubtleMoney text={props.value} /></Text>
      {owned ? <Text type="supporting" color="secondary">{props.quantity} {props.symbol}</Text> : <TrendDelta value={props.deltaPercent} />}
    </span>} />;
  return item;
}
