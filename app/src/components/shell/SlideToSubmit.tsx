import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import shimmer from '../trail/ThinkingTrail.module.css';
import { SubmitAura } from './SubmitAura';
import { SubmitMotes } from './SubmitMotes';
import type { MoteField } from './particleMotes';
import { useSlideInput } from './useSlideInput';
// The bar is as tall as the journeys' primary button, whose size is the dock's.
import '../../theme/dock-context.css';
import '../../theme/slide-submit.css';
import styles from './SlideToSubmit.module.css';

export type SlideSubmitMode = 'review' | 'sending' | 'sent';

// Canvas numbers cannot read CSS tokens: the motes gathering behind the knob while it is held.
const WAKE: MoteField = { mode: 'stream', speed: 70, turbulence: 0.9, eddy: 60, density: 44, size: 1.5, life: 1.2 };
const ICONS = { slide: 'M9 6l6 6-6 6', loading: 'M12 4a8 8 0 1 0 8 8' } as const;
type IconName = keyof typeof ICONS;

function Knob({ shown }: { shown: IconName }) {
  return <span className={styles.knob} aria-hidden="true">
    {(['slide', 'loading'] as const).map((name) => <svg key={name} viewBox="0 0 24 24"
      className={`${styles.icon}${name === 'loading' ? ` ${styles.spinner}` : ''}`} data-on={name === shown ? '' : undefined}>
      <path d={ICONS[name]} />
    </svg>)}
  </span>;
}

export interface SlideToSubmitProps {
  /** Where the work stands; the bar takes its shape from it once the slide has been accepted. */
  mode: SlideSubmitMode;
  /** Label at rest, and the slider's accessible name. */
  label: string;
  actionLabel: string;
  /** Let go at the end. Returning false refuses the slide (the work could not start) and the knob goes home. */
  onSubmit: () => boolean | void;
  /** The button the loader opens into. */
  onAction: () => void;
  /** The work finished and the circle starts opening into the button: where the knob is, in window px. */
  onSettle?: (origin: { x: number; y: number }) => void;
}

// A whole submission on one object that changes shape (2026-12-13, direct request; after Premlab's slide-to-submit):
// slide the knob across the pill, plasma and motes gathering behind it; let go at the end and the pill closes to a circle
// in the middle, a loader kept alive by SubmitAura; when done the circle opens straight into the button as the ring sweeps.
export function SlideToSubmit({ mode, label, actionLabel, onSubmit, onAction, onSettle }: SlideToSubmitProps) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const action = useRef<HTMLDivElement>(null);
  const [isAccepted, setIsAccepted] = useState(false);
  const isLocked = isAccepted || mode !== 'review';
  const input = useSlideInput({ bar: root, track, isLocked, onSubmit: () => {
    const isStarted = onSubmit() !== false;
    setIsAccepted(isStarted);
    return isStarted;
  } });
  // Back on review after a send (the work fell through): a resting slider again.
  const [seenMode, setSeenMode] = useState(mode);
  if (seenMode !== mode) {
    setSeenMode(mode);
    if (mode === 'review') { setIsAccepted(false); input.reset(); }
  }
  const phase = mode === 'sent' ? 'sent' : isLocked ? 'loading' : input.phase;
  const isHeld = phase === 'dragging' || phase === 'armed';
  const onSettleRef = useRef(onSettle);
  useLayoutEffect(() => { onSettleRef.current = onSettle; });
  useLayoutEffect(() => {
    if (phase !== 'sent') return;
    const knob = root.current?.querySelector(`.${styles.knob}`)?.getBoundingClientRect();
    if (knob) onSettleRef.current?.({ x: knob.left + knob.width / 2, y: knob.top + knob.height / 2 });
  }, [phase]);
  // Whoever submitted from the keyboard finds the focus on the button the slider became.
  useEffect(() => {
    if (phase === 'sent' && root.current?.contains(document.activeElement)) action.current?.querySelector('button')?.focus();
  }, [phase]);
  return <div ref={root} className={styles.root} data-slide-submit={phase}>
    <div className={styles.bar}>
      <span className={styles.pool} aria-hidden="true" />
      {isLocked && <SubmitAura isWorking={phase === 'loading'} />}
      <div ref={track} className={styles.track}>
        <div className={styles.wake} aria-hidden="true">{isHeld && <SubmitMotes field={WAKE} className={styles.motes} />}</div>
      </div>
      <div className={styles.restLabel} aria-hidden="true"><span className={shimmer.shimmerText}>{label}</span></div>
      {phase === 'sent' && <div ref={action} className={styles.action}>
        <Button label={actionLabel} variant="contrast" className={styles.actionButton} onClick={onAction} />
      </div>}
      <div className={styles.carriage}>
        <Knob shown={isLocked ? 'loading' : 'slide'} />
        <div role="slider" tabIndex={isLocked ? -1 : 0} aria-label={label} aria-valuemin={0} aria-valuemax={100}
          aria-valuenow={isLocked ? 100 : input.percent} aria-valuetext={`${isLocked ? 100 : input.percent}%`}
          aria-disabled={isLocked ? true : undefined} className={styles.handle} {...input.handlers} />
      </div>
    </div>
  </div>;
}
