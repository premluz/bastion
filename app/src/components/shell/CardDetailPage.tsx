import { useEffect, useLayoutEffect, useRef, useState, type AnimationEvent, type MouseEvent } from 'react';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { Heading } from '@astryxdesign/core/Heading';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { CardDeck } from './CardDeck';
import { config } from '../../config';
import { VirtualCardPlaceholder } from './VirtualCardPlaceholder';
import { EarningBadge } from './EarningBadge';
import { WalletActionRow } from './WalletActionRow';
import { ActivityGroups } from './ActivityGroups';
import { LinkChips } from '../nodes/LinkChips';
import { MONEY_PLACEHOLDER } from './moneySummary';
import { useMoney } from './useMoney';
import { WALLET_CARDS, type WalletCard } from './cardData';
import heroBalanceStyles from '../../theme/heroBalance.module.css';
import styles from './CardDetailPage.module.css';

export interface CardDetailPageProps {
  card: WalletCard;
  /** On-screen rect of the front card of Money's fan when it was tapped: where the deck grows from. */
  sourceRect: DOMRect;
  /** Leaving has been asked for: the page plays its exit, then calls onClose. */
  isClosing: boolean;
  /** Asks to leave (the header's Back, when the page has one). */
  onCloseRequest: () => void;
  onClose: () => void;
  /** The way back is the dock's (MonolithNavigation, theme/dock-context.css), so the header has none. */
  isBackInDock: boolean;
}

type DetailTab = 'transactions' | 'benefits';

// Same pill-chip treatment as Discover's own category row (2026-09-16
// follow-up, direct feedback: "Transactions Benefits should be pill
// style tabs same as on discover All Crypto") — LinkChips itself (the
// exact component/markup Discover's row is), with a local
// "#card/tab/..." href namespace and a local delegated click handler,
// same two-line data-explore-link pattern Investments' own category
// chips already use for the identical "real component, local state, no
// navigation" need.
const DETAIL_TABS = [
  { id: 'transactions', label: 'Transactions', href: '#card/tab/transactions' },
  { id: 'benefits', label: 'Benefits', href: '#card/tab/benefits' },
] as const;

// Card Details screen (2026-09-16, direct feedback against a reference
// screenshot: "let's build card details page, needs to be seamless
// transition/animation, card in money view moves up and scale during
// page transition"). Full-screen overlay lifted to MobileFrame.tsx
// (useMobileFrame's own selectedCard state), not a Dialog — Astryx's
// Dialog bakes its own scale/translate enter keyframes onto the WHOLE
// dialog surface (confirmed via its own source), which would fight a
// custom per-element transform on the card art specifically. This is a
// plain absolutely-positioned overlay, same technique MobileFrame's own
// .page/.content layers already use, giving full control over animating
// ONLY the card while the rest of the page fades/slides in normally.
//
// Shared-element transform is hand-rolled FLIP (no animation library in
// this stack, same discipline CardDeck's own throw physics and
// AssetTrendGlyph's reveal animation already follow): on mount, measure
// the card art's own real resting rect, compute the delta against
// sourceRect (the deck's real on-screen position at tap time), apply
// that delta as an un-transitioned inverse transform so the card starts
// exactly where the deck's card was, then clear it one frame later WITH
// a transition — the browser animates the card from the deck's position
// into its resting spot. Reversed symmetrically on close.
function caption(card: WalletCard | undefined) {
  if (!card) throw new Error('CardDetailPage: the deck fronted a card that is not in the wallet.');
  return <div className={styles.caption}>
    <Text type="body" hasTabularNumbers>{`${card.name} · ${card.network} •••• ${card.lastFourDigits}`}</Text>
    <Text type="supporting" color="secondary">{`Spends from ${card.spendsFrom}`}</Text>
  </div>;
}

export function CardDetailPage({ card, sourceRect, isClosing, onCloseRequest, onClose, isBackInDock }: CardDetailPageProps) {
  const [tab, setTab] = useState<DetailTab>('transactions');
  const cardRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const cardIndex = WALLET_CARDS.findIndex((candidate) => candidate.id === card.id);
  if (cardIndex < 0) throw new Error(`CardDetailPage: card "${card.id}" is not in the wallet.`);
  // CardDeck always starts on its first child, so the card that was asked for leads.
  const cards = [...WALLET_CARDS.slice(cardIndex), ...WALLET_CARDS.slice(0, cardIndex)];
  const money = useMoney();

  function onTabClick(event: MouseEvent<HTMLElement>) {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest('[data-explore-link]');
    const href = link?.getAttribute('data-explore-link');
    if (!href?.startsWith('#card/tab/')) return;
    event.preventDefault();
    const id = href.split('/')[2];
    if (id === 'transactions' || id === 'benefits') setTab(id);
  }

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transition = 'none';
    const frontCard = el.querySelector('[data-front="true"]');
    if (!frontCard) throw new Error('CardDetailPage: the deck has no front card to grow from.');
    // Measured at rest: a second run of this effect (StrictMode) must not read the pose the first one left.
    el.style.transform = 'none';
    const restRect = el.getBoundingClientRect();
    const frontRect = frontCard.getBoundingClientRect();
    // One scale, about the stage's top-left (.deckStage's origin), that lays the deck's front card over the fan's:
    // the fan is the deck's rest pose in small (MoneyCardRow), so the deck grows out of it undistorted.
    const scale = sourceRect.width / frontRect.width;
    const translateX = sourceRect.left - restRect.left - (frontRect.left - restRect.left) * scale;
    const translateY = sourceRect.top - restRect.top - (frontRect.top - restRect.top) * scale;
    el.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
    // Force layout before clearing the transform: without it the two style writes coalesce and the deck just
    // appears at rest, with nothing to animate from.
    el.getBoundingClientRect();
    el.style.transition = `transform var(--shell-mode-duration) var(--ease-float)`;
    el.style.transform = 'translate(0, 0) scale(1)';
    // Runs once per mount only (a fresh CardDetailPage instance per open,
    // per MobileFrame.tsx's own key-less conditional render) — sourceRect
    // is only ever meaningful at the moment this page first appears.
  }, []);

  // A very fast exit (2026-10-23, direct feedback; motion-language.md): the whole page shrinks
  // back toward the card it opened from and fades, its sections leaving bottom-up — the
  // entrance run backwards. The page may be scrolled far from the card, so it is the page
  // that returns, not the card. Unmounts when the page's own exit animation ends.
  useLayoutEffect(() => {
    if (!isClosing) return;
    const root = rootRef.current;
    if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) { onClose(); return; }
    const rootRect = root.getBoundingClientRect();
    root.style.setProperty('--detail-exit-origin', `${sourceRect.left + sourceRect.width / 2 - rootRect.left}px ${sourceRect.top + sourceRect.height / 2 - rootRect.top}px`);
    // Runs once per close: the page unmounts when its exit ends.
  }, [isClosing]);
  function onAnimationEnd(event: AnimationEvent<HTMLDivElement>) {
    if (isClosing && event.target === event.currentTarget) onClose();
  }

  return (
    <div ref={rootRef} className={styles.root} data-closing={isClosing} data-back-in-dock={isBackInDock ? '' : undefined} role="dialog" aria-label="Cards" onAnimationEnd={onAnimationEnd}>
      <header className={styles.header}>
        {!isBackInDock && <IconButton label="Back" icon={<Icon icon="chevronLeft" />} variant="ghost" onClick={onCloseRequest} />}
      </header>
      <div className={styles.body}>
        <div className={styles.balanceBlock}>
          <Heading level={1} type="display-1" className={heroBalanceStyles.heroBalance}>
            ${money.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Heading>
          {/* Aura shows only this (aura.css): the APY, token, info icon and estimated annual earnings give way to "Earning N%". */}
          <div className={styles.earningOnly} data-earning-only><EarningBadge rate={MONEY_PLACEHOLDER.earningRate} /></div>
          <div className={styles.apyRow} data-apy-row>
            <Text type="supporting" weight="semibold" className={styles.apy}>{MONEY_PLACEHOLDER.apy}% APY</Text>
            <Text type="supporting" color="secondary">· mUSD</Text>
            <Icon icon="info" size="sm" color="secondary" />
            <Text type="supporting" color="secondary">· Est. annual</Text>
            <Text type="supporting" weight="semibold" hasTabularNumbers className={styles.apy}>
              ${(money.total * MONEY_PLACEHOLDER.apy / 100).toFixed(2)}
            </Text>
          </div>
        </div>

        {/* The swipeable deck Money used to carry (2026-11-29, direct feedback), captioned with its front card. */}
        <div ref={cardRef} className={styles.deckStage}>
          <CardDeck aria-label="Cards" layout={config.cards.deckLayout} renderDetails={(index) => caption(cards[index])}>
            {cards.map((item) => <VirtualCardPlaceholder key={item.id} lastFourDigits={item.lastFourDigits} />)}
          </CardDeck>
        </div>

        {/* Show details/Freeze/Manage card, moved here from a small
            ghost-icon row (2026-09-16 follow-up, direct feedback: "hide
            Pause settings remove and change them... move them under
            card") — same circular-icon-with-label styling as every
            other WalletActionRow variant, not icon-only pills. Manage
            card moved up from Money's own action row below (which drops
            to three actions) rather than appearing in both places. */}
        <WalletActionRow variant="card" shape="circle" />

        <WalletActionRow variant="money" shape="circle" />

        <div onClick={onTabClick}>
          <LinkChips label="Card detail tabs" variant="chips" active={tab} links={[...DETAIL_TABS]} />
        </div>

        {tab === 'transactions' ? (
          <ActivityGroups entries={money.history} />
        ) : (
          // No real card-benefits content exists in the universe seed
          // (cashbackPercent is the only authored benefit, already shown
          // on WalletCardTile elsewhere) — an honest empty state rather
          // than fabricating perks copy, same posture MoneyPage's own
          // Earn/NFTs sections held before they had real data.
          <EmptyState title="No benefits yet" description="Card benefits will appear here once available." />
        )}
      </div>
    </div>
  );
}
