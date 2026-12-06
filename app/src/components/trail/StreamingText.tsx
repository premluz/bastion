import { useMemo } from 'react';
import { split, tokenize, type Unit } from './streamEngine';
import { useStreamingText } from './useStreamingText';
import { prefersReducedMotion } from './reducedMotion';
import styles from './StreamingText.module.css';

export interface StreamingTextProps {
  text: string;
  /** What the edge moves by: characters, or whole words. */
  unit?: Unit;
  /** Base speed in units per second. */
  speed?: number;
  /** Speed up while much text is waiting. */
  catchUp?: boolean;
  /** Units in the moving edge. */
  edge?: number;
  /** Colour the edge with --streaming-text-tint; off, the edge only fades from the ink. */
  tinted?: boolean;
  /** 'out' plays the stream backwards (2026-12-06, direct request: "reverse streaming"): the text clears from its end
   *  behind the same feathered edge, and stays cleared. */
  direction?: 'in' | 'out';
  /** Called once per text, when the last glyph has settled (at once under reduced motion). */
  onComplete?: () => void;
  className?: string;
}

const DEFAULT_SPEED = 45;
const DEFAULT_EDGE = 8;

// Text that streams in behind a feathered edge (2026-11-09, direct request: the composer's soft stream everywhere, the
// "Pay Priya" header's rough mask replaced by it), ported from premlab's StreamingText without its scramble, caret and
// mono options. Still one plain text node when it has settled.
export function StreamingText({ text, unit = 'character', speed = DEFAULT_SPEED, catchUp = true, edge = DEFAULT_EDGE, tinted = false, direction = 'in', onComplete, className }: StreamingTextProps) {
  const units = useMemo(() => tokenize(text, unit), [text, unit]);
  const reduced = prefersReducedMotion();
  const total = units.length + edge;
  const progress = useStreamingText(`${direction}:${unit}:${text}`, total, { rate: speed, catchUp, reduced, onComplete });
  const shown = direction === 'out' ? total - progress : progress;
  const rootClass = className ? `${styles.root} ${className}` : styles.root;
  if (direction === 'in' && (reduced || shown >= total)) return <span data-phase="done" className={rootClass}>{text}</span>;
  const segments = split(units, direction === 'out' && reduced ? 0 : shown, edge);
  return (
    <span data-phase="streaming" aria-busy="true" className={rootClass}>
      <span className={styles.assistive}>{text}</span>
      <span aria-hidden="true">
        {segments.settled}
        <span className={styles.edge} {...(tinted ? { 'data-tint': '' } : {})}>{segments.edge}</span>
        <span className={styles.pending}>{segments.pending}</span>
      </span>
    </span>
  );
}
