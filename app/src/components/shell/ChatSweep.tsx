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
export function ChatSweep({ isOpen }: { isOpen: boolean }) {
  const [sweep, setSweep] = useState<Sweep>({ wasOpen: isOpen, id: 0 });
  const [running, setRunning] = useState(0);
  if (sweep.wasOpen !== isOpen) {
    const starts = isOpen && !prefersReducedMotion();
    setSweep({ wasOpen: isOpen, id: starts ? sweep.id + 1 : sweep.id });
    if (starts) setRunning(sweep.id + 1);
  }
  const canvas = useRef<HTMLCanvasElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (running === 0 || !canvas.current || !veil.current) return;
    const played = playChatSweep(canvas.current, veil.current);
    if (!played) { setRunning(0); return; }
    const end = () => setRunning((current) => (current === running ? 0 : current));
    played.finished.then(end, (error: unknown) => {
      // Cancelled when this sweep is replaced or unmounted: expected. Anything else is a real failure.
      if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
      end();
    });
    return played.cancel;
  }, [running]);
  return running === 0 ? null : <>
    <div key={`veil-${running}`} ref={veil} className={styles.veil} aria-hidden="true" />
    <canvas key={running} ref={canvas} className={styles.sweep} aria-hidden="true" />
  </>;
}
