import { useRef } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import type { WalletCard } from './cardData';
import styles from './MoneyCardRow.module.css';

export interface MoneyCardRowProps {
  card: WalletCard;
  /** Opens the card's page from the thumbnail's place on screen. */
  onManage: (id: string, rect: DOMRect) => void;
}

// One compact row for the card (2026-11-24, Money brief), in place of the stacked deck and its dots: a matte black
// thumbnail crossed by the brand's one copper slit, the card's name, where it spends from, and Manage.
export function MoneyCardRow({ card, onManage }: MoneyCardRowProps) {
  const thumb = useRef<HTMLSpanElement>(null);
  const manage = () => {
    if (!thumb.current) throw new Error('MoneyCardRow: the card thumbnail is not mounted.');
    onManage(card.id, thumb.current.getBoundingClientRect());
  };
  return <section className={styles.panel} aria-label="Card">
    <span ref={thumb} className={styles.thumb} aria-hidden="true"><span className={styles.slit} /></span>
    <span className={styles.name}>
      <Text type="body" weight="medium" hasTabularNumbers>{`${card.network} •••• ${card.lastFourDigits}`}</Text>
      <Text type="supporting" color="secondary">{`Spends from ${card.spendsFrom}`}</Text>
    </span>
    <Button label="Manage" variant="secondary" size="sm" className={styles.manage} onClick={manage} data-manage-cards />
  </section>;
}
