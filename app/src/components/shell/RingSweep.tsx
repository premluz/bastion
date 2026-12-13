import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { prefersReducedMotion } from '../trail/reducedMotion';
import { createRingLens } from './ringLens';
import { PageAuraBeam } from './PageAuraBeam';
import type { Point } from './ringSweepGeometry';
import { playRingSweep } from './ringSweepRenderer';
import { createRingWake, crossAll } from './ringWake';
import styles from './RingSweep.module.css';

type Phase = 'before' | 'sweeping' | 'after';

/** A cancelled ring (the screen left under it) is not a failure; anything else is. */
const isAbort = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

export interface RingSweepProps {
  /** The screen until the ring. */
  before: ReactNode;
  /** The screen the ring brings. */
  after: ReactNode;
  /** True plays the ring from `origin`, once; it does not play back. */
  isSwept: boolean;
  /** Where the ring starts, in window px (the slider's knob). */
  origin: Point | null;
}

// A ring of light that grows from a point until it has crossed the whole screen, bringing the next screen inside it
// (2026-12-13, direct request: "we lack that sweep", Premlab's slide-to-submit-v2). The picture swells where the rim
// crosses it (ringLens) and is blurred just inside it; the light is WebGL (ringSweepRenderer). Its canvas and veil cover
// the nearest positioned ancestor (the journey's or the pane stage's screen), so the root itself is left unpositioned.
// Reduced motion, or no WebGL2: the screens swap at once.
export function RingSweep({ before, after, isSwept, origin }: RingSweepProps) {
  const filterId = `ring-sweep-${useId().replace(/:/g, '')}`;
  const refs = { canvas: useRef<HTMLCanvasElement>(null), outgoing: useRef<HTMLDivElement>(null), incoming: useRef<HTMLDivElement>(null),
    aura: useRef<HTMLDivElement>(null), veil: useRef<HTMLDivElement>(null), screens: useRef<HTMLDivElement>(null), filter: useRef<SVGFilterElement>(null) };
  const [phase, setPhase] = useState<Phase>(isSwept ? 'after' : 'before');
  if (isSwept && phase === 'before') setPhase(prefersReducedMotion() || !origin ? 'after' : 'sweeping');
  useLayoutEffect(() => {
    const [canvas, outgoing, incoming, aura, veil, screens, filter] = [refs.canvas.current, refs.outgoing.current, refs.incoming.current,
      refs.aura.current, refs.veil.current, refs.screens.current, refs.filter.current];
    if (phase !== 'sweeping' || !origin || !canvas || !outgoing || !incoming || !aura || !veil || !screens || !filter) return undefined;
    // The lens is a filter on the screens; its url names this instance's <filter>, so it is set here, not in the stylesheet.
    screens.style.setProperty('--ring-sweep-filter', `url(#${filterId})`);
    const play = playRingSweep({ canvas, outgoing, incoming, aura, veil, screens, lens: createRingLens(filter), wake: createRingWake(incoming, origin) }, origin);
    if (!play) { setPhase('after'); return undefined; }
    let isCurrent = true;
    play.finished.then(() => { if (isCurrent) setPhase('after'); }, (error: unknown) => { if (!isAbort(error)) throw error; });
    return () => { isCurrent = false; play.cancel(); screens.style.removeProperty('--ring-sweep-filter'); };
    // Played once per sweep: the refs are stable, and origin is set once, before the ring.
  }, [phase, origin, filterId]);
  // Whatever still waits for the ring lands once it has gone, or at once where there was none.
  useLayoutEffect(() => { if (phase === 'after' && refs.incoming.current) crossAll(refs.incoming.current); }, [phase]);
  const isSweeping = phase === 'sweeping';
  return <div className={styles.root} data-ring-sweep={phase}>
    {phase !== 'before' && <PageAuraBeam ref={refs.aura} />}
    <svg className={styles.defs} aria-hidden="true"><filter ref={refs.filter} id={filterId} /></svg>
    <div ref={refs.screens} className={styles.screens}>
      {phase !== 'after' && <div key="before" ref={refs.outgoing} className={styles.screen} inert={isSweeping} aria-hidden={isSweeping}>{before}</div>}
      {phase !== 'before' && <div key="after" ref={refs.incoming} className={styles.screen} data-incoming="">{after}</div>}
    </div>
    {isSweeping && <div ref={refs.veil} className={styles.veil} aria-hidden="true" />}
    {isSweeping && <canvas ref={refs.canvas} className={styles.canvas} aria-hidden="true" />}
  </div>;
}
