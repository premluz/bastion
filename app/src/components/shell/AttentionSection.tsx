import { useEffect, type TransitionEvent } from 'react';
import { AttentionCard } from './AttentionCard';
import { CaughtUpCard } from './CaughtUpCard';
import { PromoCarousel } from './PromoCarousel';
import { SuggestionList } from './SuggestionList';
import { RecentTransactions } from './RecentTransactions';
import { useMoney } from './useMoney';
import { PULSE_ITEMS } from '../../engine/attentionQueue';
import { config } from '../../config';
import { preloadScenarioNodes } from '../../registry/registry';
import type { AttentionQueue } from './useAttentionQueue';
import type { AttentionItem } from '../../engine/attentionQueue';
import '../../theme/attention.css';
import styles from './AttentionSection.module.css';

// The attention home's body (2026-10-23, direct feedback with a mock): the queue as a
// carousel — swiping only browses, it never dismisses (vertical swipes stay the page's
// scroll). Resolving an item (its full view) takes it out; the next card comes forward.
// Pulse, below, is what the assistant noticed, in the glow home's suggestion rows on a card;
// a row hands itself to the assistant. The assistant's own work is its status line above
// the orb (GlowDock), not part of the page.
/** How many of the latest transactions the recent body lists. */
const RECENT_COUNT = 5;

export interface AttentionSectionProps {
  queue: AttentionQueue;
  onSuggestion: (text: string, prompt: string) => void;
  /** An item with a scenario expands into the assistant (2026-10-31); the others open the sheet of choices. */
  onScenario: (item: AttentionItem) => void;
  /** The recent transactions in place of the insights, with the alert banner always shown (2026-11-07, direct request). */
  hasRecent?: boolean;
  /** The transactions' title: the full history. */
  onOpenTransactions: () => void;
  /** False when the queue floats above the dock instead (DockAlert, 2026-11-14): the page keeps only the list below it. */
  showQueue?: boolean;
  /** False on the tabs home (2026-11-15, direct request): neither the recent transactions nor the insights, only the preload and the queue. */
  showList?: boolean;
}

export function AttentionSection({ queue, onSuggestion, onScenario, hasRecent = false, onOpenTransactions, showQueue = true, showList = true }: AttentionSectionProps) {
  const { history } = useMoney();
  // Every card opens a sheet of choices (the question card) or a scenario in the assistant; loaded now, they are in the
  // first frame, so the sheet opens at its final height and the card travels to where the conversation really starts,
  // instead of both jumping when the code arrives (2026-10-26 and 2026-10-31, direct feedback).
  useEffect(() => {
    preloadScenarioNodes().catch((error: unknown) => console.error('Preloading the scenario nodes failed.', error));
  }, []);
  // With the warning off there is no carousel: every item is a row at the head of the insights list (config.attention.showWarning).
  const open = (item: AttentionItem) => (item.scenario ? onScenario(item) : queue.open(item.id));
  const showWarning = config.attention.showWarning || hasRecent;
  const cards = showWarning ? queue.items : [];
  const warnings = (showWarning ? [] : queue.items).map((item) => ({ id: item.id, kind: item.kind, text: item.title, action: item.action, onSelect: () => open(item) }));
  return (
    <section className={styles.root} aria-label="Attention">
      {/* Each block is a step of the home's recede into the assistant (data-recede-step,
          AgentHomePage.module.css), counted from the bottom up. */}
      {showQueue && queue.caughtUp !== 'gone' && (cards.length > 0 || queue.caughtUp !== 'none') && <AttentionBlock queue={queue} cards={cards} onOpen={open} />}
      {/* Insights (2026-10-31, direct feedback): the plain list, no pane — the same rows as the assistant's landing — every row tappable. */}
      {showList && <div className={styles.pulse}>
        <div data-recede-step="1">
          {hasRecent ? <RecentTransactions entries={history.slice(0, RECENT_COUNT)} onOpen={onOpenTransactions} />
            : <SuggestionList items={PULSE_ITEMS} warnings={warnings} onSuggestion={onSuggestion} />}
        </div>
      </div>}
    </section>
  );
}

// The transient part (2026-10-23, direct feedback): while items wait, a carousel (its "Needs you" title and Pulse's were
// removed 2026-10-30, direct feedback); once
// the last is resolved, "You're caught up" takes exactly its place — laid over an invisible
// copy of the title and a card, so nothing below moves — then sinks away, and the block closes
// so Pulse rises into its place.
function AttentionBlock({ queue, cards, onOpen }: { queue: AttentionQueue; cards: AttentionItem[]; onOpen: (item: AttentionItem) => void }) {
  const count = cards.length;
  const isCaughtUp = queue.caughtUp === 'showing' || queue.caughtUp === 'leaving';
  const onTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (queue.caughtUp === 'leaving' && event.target === event.currentTarget) queue.finishCaughtUp();
  };
  return (
    <div className={styles.block} data-closing={queue.caughtUp === 'leaving' ? '' : undefined} onTransitionEnd={onTransitionEnd}>
      <div className={styles.blockInner}>
        <div className={styles.queue} data-hidden={isCaughtUp ? '' : undefined} aria-hidden={isCaughtUp}>
          <div data-recede-step="3">{count === 0 ? <div className={styles.cardSpace} />
            : <PromoCarousel aria-label="Items needing attention" variant="edge">
              {cards.map((item, index) => <AttentionCard key={item.id} item={item} position={index + 1} count={count}
                isProcessing={queue.processing.includes(item.id)}
                onOpen={() => onOpen(item)} />)}
            </PromoCarousel>}</div>
        </div>
        {isCaughtUp && <div className={styles.caughtUp} data-recede-step="3"><CaughtUpCard isLeaving={queue.caughtUp === 'leaving'} /></div>}
      </div>
    </div>
  );
}
