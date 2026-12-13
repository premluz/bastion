import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../trail/reducedMotion';
import { mountMotes, type MoteField } from './particleMotes';

/** Motes filling their box, in its text colour (particleMotes). Nothing is drawn under reduced motion. */
export function SubmitMotes({ field, className }: { field: MoteField; className: string | undefined }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvas.current === null || prefersReducedMotion()) return undefined;
    return mountMotes(canvas.current, field);
  }, [field]);
  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
