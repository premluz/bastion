import { Icon } from '@astryxdesign/core/Icon';
import { Item } from '@astryxdesign/core/Item';
import { ArrowTrendingUpIcon, ArrowsUpDownIcon, BanknotesIcon, BuildingLibraryIcon, ChartPieIcon, ChevronRightIcon, CreditCardIcon, NewspaperIcon, ShoppingBagIcon, UserIcon } from '@heroicons/react/24/outline';
import { AGENT_SUGGESTIONS } from '../../engine/agentAgenda';
import type { AttentionKind, PULSE_ITEMS } from '../../engine/attentionQueue';
import type { HOME_INSIGHTS, PulseRow } from '../../engine/homeSlides';
import { ATTENTION_ICON } from './attentionIcons';
import { config } from '../../config';
import '../../theme/agent-dock.css';
import styles from './SuggestionList.module.css';

// The list itself lives with the agenda (engine/agentAgenda.ts), so what the home
// suggests and what the agent goes over in voice mode are one list.
const ICONS = { mortgage: BuildingLibraryIcon, opportunities: ArrowTrendingUpIcon, 'payment-request': UserIcon, portfolio: ChartPieIcon,
  'portfolio-gain': ChartPieIcon, subscriptions: CreditCardIcon, 'idle-cash': BanknotesIcon, dining: ShoppingBagIcon, mover: ArrowsUpDownIcon,
  headline: NewspaperIcon } as const;

type Suggestion = (typeof AGENT_SUGGESTIONS)[number] | (typeof PULSE_ITEMS)[number] | (typeof HOME_INSIGHTS)[number] | PulseRow;

/** An attention item shown as a row at the head of the list, its mark in the card's own tone (config.attention.showWarning off). */
export interface WarningRow {
  id: string;
  kind: AttentionKind;
  text: string;
  action: string | undefined;
  onSelect: () => void;
}

export interface SuggestionListProps {
  /** Hands a suggestion to the assistant as the user's turn: shown as `text`, run as `prompt`. */
  onSuggestion: (text: string, prompt: string) => void;
  /** Extra class on the list, for a caller that animates its rows. */
  className?: string | undefined;
  /** The rows; the home's agenda unless given (the attention home's Pulse, 2026-10-23). */
  items?: readonly Suggestion[];
  /** `card` wraps the rows in the cards' raised surface (2026-10-23, the attention home's Pulse). `list` is a flat white
   *  surface with hairline dividers, plain icons and a chevron on every row (2026-10-30, the home's insights). */
  variant?: 'plain' | 'card' | 'list';
  /** Attention items listed first, each with its kind's coloured mark. */
  warnings?: readonly WarningRow[];
  /** Each row's action under its text, whatever config.attention.rowSubtext says (2026-12-05, the slides home: one tap-through per row). */
  hasActions?: boolean;
}

export function SuggestionList({ onSuggestion, className, items = AGENT_SUGGESTIONS, variant = 'plain', warnings = [], hasActions = config.attention.rowSubtext }: SuggestionListProps) {
  return (
    <div className={className ? `${styles.list} ${className}` : styles.list} data-variant={variant}>
      {warnings.map((row) => (
        <Item key={row.id} className={styles.item} label={row.text} labelLines={2}
          {...(config.attention.rowSubtext && row.action ? { description: row.action } : {})} onClick={row.onSelect}
          startContent={<span className={styles.icon} data-tone={row.kind}><Icon icon={ATTENTION_ICON[row.kind]} size="md" /></span>}
          {...(variant === 'list' ? { endContent: <Icon icon={ChevronRightIcon} size="sm" color="secondary" /> } : {})} />
      ))}
      {items.map((suggestion) => (
        <Item key={'key' in suggestion ? suggestion.key : suggestion.id} className={styles.item} label={suggestion.text} labelLines={2}
          {...(hasActions && 'action' in suggestion ? { description: suggestion.action } : {})}
          onClick={() => {
            // The bubble carries the question, not the row's teaser, which gives the answer away (2026-12-01, direct feedback).
            const asked = 'prompt' in suggestion ? suggestion.prompt : suggestion.text;
            onSuggestion(asked, asked);
          }}
          startContent={<span className={styles.icon}><Icon icon={ICONS[suggestion.id]} size="md" /></span>}
          {...(variant === 'list' ? { endContent: <Icon icon={ChevronRightIcon} size="sm" color="secondary" /> } : {})} />
      ))}
    </div>
  );
}
