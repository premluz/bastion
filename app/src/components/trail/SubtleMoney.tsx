import { moneyParts } from './moneyCents';
import styles from './MoneyText.module.css';

// Any text with dollar amounts in it, their cents smaller and quieter (theme/money.css), switched by Settings like
// MoneyText's: for the many figures that arrive as finished strings (rows, tables, captions). Text with no amount in it
// is returned as it was, so it can wrap any figure without changing the ones that are not money.
export function SubtleMoney({ text }: { text: string }) {
  const parts = moneyParts(text);
  if (!parts.some((part) => part.isCents)) return text;
  return <>{parts.map((part, index) => (part.isCents ? <span key={index} className={styles.cents}>{part.text}</span> : part.text))}</>;
}
