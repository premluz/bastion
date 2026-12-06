import { useState } from 'react';
import { StreamingText } from './StreamingText';

export interface ReplacingTextProps {
  text: string;
  /** Units per second, for both the clearing and the writing. */
  speed: number;
  /** Only while the text stands still: a class whose own painting (a shimmer) would fight the stream's edge. */
  settledClassName?: string | undefined;
}

type Phase = 'still' | 'out' | 'in';

// A line that changes by unwriting itself and writing the new words (2026-12-06, direct request: "reverse streaming to
// remove text"): the old text streams out from its end, then the new one streams in, on the same feathered edge.
// Shown first, a text simply stands; a change that arrives mid-run lands when the clearing ends.
export function ReplacingText({ text, speed, settledClassName }: ReplacingTextProps) {
  const [current, setCurrent] = useState(text);
  const [phase, setPhase] = useState<Phase>('still');
  if (text !== current && phase !== 'out') setPhase('out');
  if (phase === 'out') return <StreamingText key={`out|${current}`} text={current} speed={speed} catchUp={false} direction="out"
    onComplete={() => { setCurrent(text); setPhase('in'); }} />;
  if (phase === 'in') return <StreamingText key={`in|${current}`} text={current} speed={speed} catchUp={false}
    onComplete={() => setPhase('still')} />;
  return <span className={settledClassName}>{current}</span>;
}
