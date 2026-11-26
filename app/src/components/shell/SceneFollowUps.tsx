import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import type { SceneFollowUp } from '../../contracts/scene';
import exploreStyles from '../nodes/ExploreComponents.module.css';
import styles from './SceneFollowUps.module.css';

export interface SceneFollowUpsProps {
  followUps: readonly SceneFollowUp[];
  /** Asks the follow-up as the user's next turn: `label` is what the thread shows, `intent` what resolves. */
  onAsk: (label: string, intent: string) => void;
}

// A scene's authored next questions under its answer (2026-11-26, Prem: suggested questions after an answer, as in the
// assistant reference). Shell-level, not a registry node: asking is a shell action, and the chips are the Explore chips.
export function SceneFollowUps({ followUps, onAsk }: SceneFollowUpsProps) {
  if (followUps.length === 0) return null;
  return <section className={styles.followUps} aria-label="Suggested questions">
    <Text type="supporting" color="secondary">Suggested questions</Text>
    <div className={exploreStyles.chips}>
      {followUps.map((followUp) => <span key={followUp.intent} className={exploreStyles.chipWrap}>
        <Token label={followUp.label} size="lg" className={exploreStyles.chip} onClick={() => onAsk(followUp.label, followUp.intent)} />
      </span>)}
    </div>
  </section>;
}
