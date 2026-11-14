import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Text } from '@astryxdesign/core/Text';
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { MoneyText } from '../trail/MoneyText';
import { countUpStart } from '../trail/countUp';
import heroBalanceStyles from '../../theme/heroBalance.module.css';
import styles from './BalanceTotal.module.css';

export interface BalanceTotalProps {
  label: string;
  value: number;
  isHidden: boolean;
  onToggleHidden: () => void;
  level: 1 | 2;
  /** The home's receding blocks (AgentHomePage.module.css). */
  recedeStep?: string;
  /** The figure to roll from as the page lands, when it has changed since it was last shown (a transfer); else it counts up. */
  countFrom?: number | undefined;
}

const formatAmount = (value: number) => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatUsd = (value: number) => `$${formatAmount(value)}`;
/** A change in value in dollars (2026-11-10, direct request: it carries its $): a gain (or none) its +, a loss its own −. */
export const formatSignedAmount = (value: number) => `${value >= 0 ? '+' : '−'}$${formatAmount(Math.abs(value))}`;

// A page's main balance (2026-11-04, direct feedback: the Money page as the home): a title, an eye to hide every figure on
// the page, and the figure in the shared hero style with subtle cents. It counts up to itself as the page lands (MoneyText's countFrom).
export function BalanceTotal({ label, value, isHidden, onToggleHidden, level, recedeStep, countFrom }: BalanceTotalProps) {
  return (
    <section className={styles.total} aria-label={label} {...(recedeStep ? { 'data-recede-step': recedeStep } : {})}>
      <div className={styles.label}>
        <Text type="label" color="secondary" data-eyebrow>{label}</Text>
        <IconButton label={isHidden ? 'Show balances' : 'Hide balances'} variant="ghost" size="sm" className={styles.eye}
          icon={<Icon icon={isHidden ? EyeSlashIcon : EyeIcon} size="sm" />} aria-pressed={isHidden} onClick={onToggleHidden} />
      </div>
      <Heading level={level} type="display-1" className={heroBalanceStyles.heroBalance}><MoneyText text={isHidden ? '••••••' : formatUsd(value)} {...(isHidden ? {} : { countFrom: formatUsd(countFrom ?? countUpStart(value)) })} /></Heading>
    </section>
  );
}
