import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../trail/LabelReveal';
import { playChatSweep } from './chatSweepRenderer';
import '../../theme/chat-sweep.css';
import styles from './ChatSweep.module.css';

interface Sweep { wasOpen: boolean; id: number }

// Opening the assistant sweeps an iridescent band across the screen (theme/chat-sweep.css). The canvas exists only while
// a sweep runs, and mounts in the same commit as the opening, so the opening's view transition captures it. Not under
// reduced motion. Under the band, a veil blurs (and, by its token, dims) what is still ahead of the dome, so the screen
// sharpens as the wave passes over it (2026-11-06, direct request: glimm "combined with blur").
// The front is also a mask (2026-12-03, direct feedback: the new content came too late): while the canvas is mounted, the
// layers marked data-chat-sweep-side are cut by it, "ahead" (the page that leaves) showing only where the front has not
// been and "behind" (the landing that arrives) only where it has (theme/chat-sweep.css).
export function ChatSweep({ isOpen }: { isOpen: boolean }) {
  const [sweep, setSweep] = useState<Sweep>({ wasOpen: isOpen, id: 0 });
  const [running, setRunning] = useState(0);
  if (sweep.wasOpen !== isOpen) {
    const starts = isOpen && !prefersReducedMotion();
    setSweep({ wasOpen: isOpen, id: starts ? sweep.id + 1 : sweep.id });
    if (starts) setRunning(sweep.id + 1);
    // Closing ends a sweep still on its way, so the page's return is never cut by a front that is no longer wanted.
    if (!isOpen) setRunning(0);
  }
  const canvas = useRef<HTMLCanvasElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (running === 0 || !canvas.current || !veil.current) return;
    const followers = [...document.querySelectorAll<HTMLElement>('[data-chat-sweep-side]')];
    const played = playChatSweep(canvas.current, veil.current, followers);
    if (!played) { setRunning(0); return; }
    // A sweep cancelled by its clean-up settles after it, and its update, a no-op then, stayed queued: replayed on a later
    // render it undid the next opening's sweep, so every second opening lost its transition (2026-12-06, direct feedback).
    let isCurrent = true;
    const end = () => { if (isCurrent) setRunning(0); };
    played.finished.then(end, (error: unknown) => {
      // Cancelled when this sweep is replaced or unmounted: expected. Anything else is a real failure.
      if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
      end();
    });
    return () => { isCurrent = false; played.cancel(); };
  }, [running]);
  return running === 0 ? null : <>
    <div key={`veil-${running}`} ref={veil} className={styles.veil} aria-hidden="true" />
    <canvas key={running} ref={canvas} className={styles.sweep} data-chat-sweep="" aria-hidden="true" />
  </>;
}
