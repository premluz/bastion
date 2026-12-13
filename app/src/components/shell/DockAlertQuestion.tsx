import { useEffect, useState, type TransitionEvent } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { SceneRenderer } from '../../renderer/SceneRenderer';
import { buildResolutionScene, type AttentionItem } from '../../engine/attentionQueue';
import { config } from '../../config';
import { StreamingText } from '../trail/StreamingText';
import { prefersReducedMotion } from '../trail/reducedMotion';
import styles from './DockAlertQuestion.module.css';

/** Units a second: the title writes itself as the choices rise under it. */
const TITLE_SPEED = 90;

export interface DockAlertQuestionProps {
  item: AttentionItem;
  /** True: the banner is grown and asking. False: the question folds away, then leaves the page. */
  isOpen: boolean;
  onConfirm: (choice: string) => void;
  onCancel: () => void;
}

type Step = 'waiting' | 'title';

// What the grown banner says: a header only, then the choices (2026-12-13, direct feedback: no prose under the title, and
// the choices rise as soon as the title starts writing, so the pane is usable sooner). The title writes itself once the
// banner's line has unwritten, and the choices and Confirm rise one after another under it. All of it is laid out from
// the first frame, unpainted, so the banner grows once, to its full height.
function Question({ item, onConfirm, onCancel }: Omit<DockAlertQuestionProps, 'isOpen'>) {
  const [choice, setChoice] = useState('');
  const [step, setStep] = useState<Step>(() => (prefersReducedMotion() ? 'title' : 'waiting'));
  useEffect(() => {
    if (step !== 'waiting') return undefined;
    const timer = window.setTimeout(() => setStep('title'), config.attention.askStreamDelayMs);
    return () => window.clearTimeout(timer);
  }, [step]);
  return <div className={styles.body} role="dialog" aria-label={item.title} data-step={step}
    onKeyDown={(event) => { if (event.key === 'Escape') onCancel(); }}>
    <div className={styles.context}>
      <Heading level={2} type="display-3">
        {step === 'waiting' ? <span className={styles.unwritten}>{item.title}</span>
          : <StreamingText text={item.title} speed={TITLE_SPEED} catchUp={false} />}
      </Heading>
    </div>
    {/* The question card reports a choice through its data attribute (rule 7), as in the sheet. */}
    <div className={styles.choices} onChange={(event) => {
      if (!(event.target instanceof Element)) return;
      const value = event.target.closest('[data-approval-card]')?.getAttribute('data-approval-value');
      if (value) setChoice(value);
    }}>
      <SceneRenderer scene={buildResolutionScene(item, choice)} />
    </div>
    {/* In its own box, which is what rises: the button's disabled look owns its opacity. */}
    <div className={styles.action}>
      <Button label="Confirm" variant="primary" className={styles.confirm} isDisabled={!choice} onClick={() => onConfirm(choice)} />
    </div>
  </div>;
}

// The banner as its own modal (2026-12-06, direct request: "this component becomes this modal… fluid like water"): the
// room the question takes inside the banner's surface. Closed it has no height; open, the surface grows by it, and the
// question stays mounted while it folds so it can leave with the move rather than be cut.
export function DockAlertQuestion({ item, isOpen, onConfirm, onCancel }: DockAlertQuestionProps) {
  const [isMounted, setIsMounted] = useState(isOpen);
  if (isOpen && !isMounted) setIsMounted(true);
  const folded = (event: TransitionEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && !isOpen) setIsMounted(false);
  };
  return <div className={styles.slot} data-open={isOpen ? '' : undefined} inert={!isOpen} onTransitionEnd={folded}>
    <div className={styles.clip}>
      {isMounted && <Question item={item} onConfirm={onConfirm} onCancel={onCancel} />}
    </div>
  </div>;
}
