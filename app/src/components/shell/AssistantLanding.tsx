import { SuggestionList } from './SuggestionList';
import { USER_FIRST_NAME } from './greeting';
import '../../theme/agent-dock.css';
import '../../theme/glow-dock.css';
import styles from './AssistantLanding.module.css';

export interface AssistantLandingProps {
  /** The composer is open: the landing is in place, its welcome and suggestions arrive. */
  isOpen: boolean;
  /** A first question has been asked: the welcome and list step aside (and the orb sinks, in GlowDock). */
  isAway: boolean;
  /** What is typed has its own rows over the field (AssistantPredictions): the suggestions make way for them. */
  isPredicting?: boolean;
  onSuggestion: (text: string, prompt: string) => void;
}

// The assistant's landing screen (2026-10-14, direct feedback): reached by sliding up
// from any page — a welcome over the orb, and the same suggestions as the home. Both
// arrive on the page recede's own stagger (2026-10-23, direct feedback: much earlier, the
// welcome and the suggestions nearly together). See AssistantLanding.module.css.
export function AssistantLanding({ isOpen, isAway, isPredicting = false, onSuggestion }: AssistantLandingProps) {
  return (
    <div className={styles.landing} data-chat-sweep-side="behind" data-open={isOpen ? '' : undefined} data-away={isAway ? '' : undefined} data-predicting={isPredicting ? '' : undefined}>
      <div className={styles.orbSlot} />
      <p className={styles.welcome}>Hey {USER_FIRST_NAME}, <strong>how can I help?</strong></p>
      <SuggestionList className={styles.list} onSuggestion={onSuggestion} />
    </div>
  );
}
