import { useRef } from 'react';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import { config } from '../../config';
import type { WalletCard } from './cardData';
import pressStyles from '../../theme/press.module.css';
import styles from './MoneyCardRow.module.css';

/** How many cards the fan shows: the deck's own visible depth (CardDeck.tsx). */
const FAN_DEPTH = 3;

export interface MoneyCardRowProps {
  cards: readonly WalletCard[];
  /** Opens the cards page from the fan's front card's place on screen. */
  onManage: (rect: DOMRect) => void;
}

// Money's way into the cards (2026-11-29, direct feedback: "manage cards rather than showing one"): the whole row is
// the tap target, as a phone list row is, led by a small fan of the user's cards. The fan is the deck's rest pose in
// small, in the deck's layout (config.cards.deckLayout), so the cards page can grow its deck out of it.
export function MoneyCardRow({ cards, onManage }: MoneyCardRowProps) {
  const front = useRef<HTMLSpanElement>(null);
  const manage = () => {
    if (!front.current) throw new Error('MoneyCardRow: the fan has no front card.');
    onManage(front.current.getBoundingClientRect());
  };
  // Rear cards first, so the front card paints last without a z-index.
  const fanned = cards.slice(0, FAN_DEPTH).reverse();
  return <section className={styles.panel} aria-label="Cards">
    <button type="button" className={`${styles.row} ${pressStyles.press}`} onClick={manage}>
      <span className={styles.fan} data-layout={config.cards.deckLayout} aria-hidden="true">
        {fanned.map((card, index) => <span key={card.id} className={styles.thumb}
          {...(index === fanned.length - 1 ? { ref: front } : {})}><span className={styles.slit} /></span>)}
      </span>
      <span className={styles.name}>
        <Text type="body">Manage cards</Text>
        <Text type="supporting" color="secondary">{cards.length === 1 ? '1 card' : `${cards.length} cards`}</Text>
      </span>
      <Icon icon={ChevronRightIcon} size="sm" color="secondary" />
    </button>
  </section>;
}
