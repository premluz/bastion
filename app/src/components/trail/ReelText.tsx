import { useEffect, useRef } from 'react';
import type { ReelPart } from './countUp';
import styles from './ReelText.module.css';

// The stagger is set by order, in the stylesheet; reels past this one share its delay.
const LAST_ORDER = 8;

function Reel({ part }: { part: Extract<ReelPart, { kind: 'reel' }> }) {
  return <span className={styles.reel} data-order={Math.min(part.order, LAST_ORDER)}>
    <span className={styles.final}>{part.char}</span>
    <span className={styles.strip} aria-hidden="true">{part.digits.map((digit, index) => <span key={index} className={styles.cell}>{digit}</span>)}</span>
  </span>;
}

/** A figure's digits turning on odometer reels (countUp.ts `reelParts`): each reel is a column of the digits it passes on
 *  its way to the figure's own, slid up behind a one-digit window. Only a transform animates, in CSS, so it keeps its
 *  frames while the main thread is busy. `onDone` fires once every reel has landed (at once when none turn), and the
 *  caller then swaps to plain text. */
export function ReelText({ parts, onDone }: { parts: ReelPart[]; onDone: () => void }) {
  const total = parts.filter((part) => part.kind === 'reel').length;
  const landed = useRef(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => { if (total === 0) done.current(); }, [total]);
  const onAnimationEnd = () => {
    landed.current += 1;
    if (landed.current >= total) done.current();
  };
  return <span className={styles.root} onAnimationEnd={onAnimationEnd}>
    {parts.map((part, index) => (part.kind === 'still' ? part.char : <Reel key={index} part={part} />))}
  </span>;
}
