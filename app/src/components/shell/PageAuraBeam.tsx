import { useLayoutEffect, useRef, useState, type Ref } from 'react';
import { prefersReducedMotion } from '../trail/reducedMotion';
import { mountPageAura } from './pageAuraRenderer';
import styles from './PageAuraBeam.module.css';

// Full-page inset edge glow adapted from Premlab's AuraBeam (slide-to-submit-v2 Receipt): revealed across the host
// screen inside the expanding RingSweep wave and kept live once settled.
export function PageAuraBeam({ ref }: { ref?: Ref<HTMLDivElement> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [isFallback, setIsFallback] = useState(false);
  useLayoutEffect(() => {
    const element = canvas.current;
    if (!element) return undefined;
    const stop = mountPageAura(element, !prefersReducedMotion());
    if (!stop) { setIsFallback(true); return undefined; }
    return stop;
  }, []);
  return (
    <div ref={ref} className={styles.root} data-page-aura="" data-fallback={isFallback ? '' : undefined} aria-hidden="true">
      {!isFallback && <canvas ref={canvas} className={styles.canvas} />}
    </div>
  );
}
