import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { TrendDelta } from '../nodes/TrendDelta';
import { SectionHeading } from '../nodes/SectionHeading';
import { MoneyText } from '../trail/MoneyText';
import { countUpStart } from '../trail/countUp';
import { formatSignedAmount, formatUsd } from './BalanceTotal';
import { EarningBadge } from './EarningBadge';
import glowStyles from '../../theme/glow.module.css';
import pressStyles from '../../theme/press.module.css';
import styles from './BalanceCategoryCard.module.css';

interface BalanceCategoryCardProps {
  label: string;
  value: number;
  changeAbs: number;
  changePercent: number;
  // When set, an "Earning N%" pill replaces the change row (2026-10-06,
  // direct feedback, Money tile on Home).
  earningRate?: number;
  // A subtle bottom glow in the change's own colour (2026-10-23, direct feedback: Investments tile on Home).
  glow?: boolean;
  /** Balances hidden (the home's eye toggle): the figure reads as dots. */
  isMasked?: boolean;
  /** The label as a section title with a chevron (SectionHeading), the whole card being its link (2026-11-07, direct feedback). */
  hasChevron?: boolean;
  /** Taller, with the change as its percentage alone (2026-11-15, direct request with a mock: "% not amount", more spacious). */
  isRoomy?: boolean;
  /** The figure to roll from as the card lands, when it has changed since it was last shown (a transfer); else it counts up. */
  countFrom?: number | undefined;
  onClick?: () => void;
}

// One category's own balance summary (2026-09-13, direct feedback: "two
// [cards] on top category crypto/money with caret, value, and underneath
// up or down") — Home renders two of these side by side (Crypto, Money).
// Filled, not outlined (2026-09-16, direct feedback: "make it fill not
// just outline") — panelFlat (border + transparent background) is now
// dropped in favour of this component's own --surface-2 fill, the same
// filled-card treatment ContributingBalanceRow/HistoryItem already use
// on this page. Still Card, not a bare div: Card is what makes
// className/padding/onClick actually apply as a real interactive
// surface (confirmed earlier this session Card spreads ...props,
// unlike RadioList).
export function BalanceCategoryCard({ label, value, changeAbs, changePercent, earningRate, glow = false, isMasked = false, hasChevron = false, isRoomy = false, countFrom, onClick }: BalanceCategoryCardProps) {
  const isUp = changeAbs >= 0;
  // The balance counts up to itself as the home lands (MoneyText's countFrom), like the total above it.
  const text = formatUsd(value);
  return (
    <Card className={`${styles.root}${onClick ? ` ${pressStyles.press}` : ''}${glow ? ` ${glowStyles.root} ${glowStyles.bottom} ${glowStyles.clipped} ${isUp ? styles.glowUp : styles.glowDown}` : ''}`} padding={6} data-roomy={isRoomy ? '' : undefined} {...(onClick ? { onClick } : {})}>
      <div className={styles.labelRow}>
        {/* supporting, not label (2026-09-13 follow-up, direct feedback:
            "crypto and money labels in balances smaller") — one step down
            on the type ramp. */}
        {hasChevron ? <SectionHeading title={label} hasChevron /> : <Text type="supporting" color="secondary" data-eyebrow>
          {label}
        </Text>}
      </div>
      <Text type="large" weight="medium" hasTabularNumbers className={styles.value}>
        <MoneyText text={isMasked ? '••••••' : text} {...(isMasked ? {} : { countFrom: formatUsd(countFrom ?? countUpStart(value)) })} />
      </Text>
      {earningRate !== undefined ? <EarningBadge rate={earningRate} /> : <div className={styles.changeRow}>
        {!isRoomy && <Text type="supporting" hasTabularNumbers className={isUp ? styles.deltaUp : styles.deltaDown}>
          <MoneyText text={formatSignedAmount(changeAbs)} />
        </Text>}
        <TrendDelta value={changePercent} />
      </div>}
    </Card>
  );
}
