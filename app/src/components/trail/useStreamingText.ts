import { useEffect, useRef, useState } from 'react';
import { advance, FRAME, type Pace, type Progress } from './streamEngine';

export interface StreamOptions extends Pace {
  reduced: boolean;
  onComplete: (() => void) | undefined;
}

/**
 * Drives the leading edge towards `total` (premlab's useStream). New text that extends the previous text continues from
 * where the edge is (streamed answers); any other change restarts from the beginning.
 */
export function useStreamingText(text: string, total: number, options: StreamOptions): number {
  const { rate, catchUp, reduced } = options;
  const progress = useRef<Progress>({ shown: 0, credit: 0 });
  const previousText = useRef(text);
  const onComplete = useRef(options.onComplete);
  onComplete.current = options.onComplete;
  // onComplete fires once per text, however often the effect re-runs.
  const completedText = useRef<string | null>(null);
  const [shown, setShown] = useState(reduced ? total : 0);

  useEffect(() => {
    const complete = () => {
      if (completedText.current === text) return;
      completedText.current = text;
      onComplete.current?.();
    };
    if (!text.startsWith(previousText.current)) progress.current = { shown: 0, credit: 0 };
    previousText.current = text;
    if (reduced || progress.current.shown >= total) {
      progress.current = { shown: total, credit: 0 };
      setShown(total);
      complete();
      return;
    }
    let handle = 0;
    let last: number | null = null;
    const step = (now: number) => {
      const elapsed = last === null ? FRAME.firstMs : Math.min(FRAME.maxMs, Math.max(0, now - last));
      last = now;
      progress.current = advance(progress.current, total, elapsed, { rate, catchUp });
      setShown(progress.current.shown);
      if (progress.current.shown < total) handle = requestAnimationFrame(step);
      else complete();
    };
    handle = requestAnimationFrame(step);
    return () => cancelAnimationFrame(handle);
  }, [text, total, rate, catchUp, reduced]);

  return shown;
}
