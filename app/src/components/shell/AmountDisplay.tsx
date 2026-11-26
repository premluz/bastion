import { Text } from '@astryxdesign/core/Text';
import { groupAmount } from '../../engine/amountInput';
import styles from './AmountDisplay.module.css';

// The amount being typed, large and centred (2026-11-06, the references' Add Cash and Send): muted while still empty, so
// "$0" reads as a prompt; a line beneath for what it is worth, or what is available.
export function AmountDisplay({ amount, prefix = '', suffix = '', caption, isOver }: { amount: string; prefix?: string; suffix?: string; caption?: string | undefined; isOver?: boolean }) {
  const isEmpty = amount === '';
  return <div className={styles.root} data-over={isOver}>
    <output className={styles.amount} data-empty={isEmpty} data-over={isOver} aria-live="polite">{prefix}{isEmpty ? '0' : groupAmount(amount)}{suffix && <span className={styles.suffix}> {suffix}</span>}</output>
    {caption && <Text type="body" color="secondary" hasTabularNumbers>{caption}</Text>}
  </div>;
}
