import { useRef } from 'react';
import { Text } from '@astryxdesign/core/Text';
import { SectionHeading } from '../nodes/SectionHeading';
import type { WalletCard } from './cardData';
import pressStyles from '../../theme/press.module.css';
import styles from './MoneyCardRow.module.css';

export interface MoneyCardRowProps {
  cards: readonly WalletCard[];
  /** Opens a card's page, growing it from that card's tile on screen. */
  onOpen: (id: string, rect: DOMRect) => void;
}

// Money's cards as a row of small cards, each with its name under it (2026-12-13, direct feedback with a reference:
// "do cards like that"): a "Cards" heading whose chevron opens the first card, then the cards side by side, scrolling
// sideways past the screen's edge. A tile opens its own card, the page growing out of the tile.
export function MoneyCardRow({ cards, onOpen }: MoneyCardRowProps) {
  const track = useRef<HTMLUListElement>(null);
  const open = (id: string, tile: HTMLElement) => onOpen(id, tile.getBoundingClientRect());
  const openFirst = () => {
    const first = cards[0];
    const tile = track.current?.querySelector<HTMLElement>('[data-card-tile]');
    if (!first || !tile) throw new Error('MoneyCardRow: there is no card to open.');
    open(first.id, tile);
  };
  return <section aria-label="Cards">
    <SectionHeading title="Cards" onSelect={openFirst} />
    <ul ref={track} className={styles.track}>
      {cards.map((card) => <li key={card.id}>
        <button type="button" className={`${styles.card} ${pressStyles.press}`} aria-label={`${card.name}, ending ${card.lastFourDigits}`}
          onClick={(event) => open(card.id, event.currentTarget.querySelector<HTMLElement>('[data-card-tile]') ?? event.currentTarget)}>
          <span className={styles.tile} data-card-tile="" aria-hidden="true">
            {card.image ? <img className={styles.art} src={card.image} alt="" /> : <span className={styles.slit} />}
          </span>
          <Text type="body">{card.name}</Text>
        </button>
      </li>)}
    </ul>
  </section>;
}
