import { SubmitMotes } from './SubmitMotes';
import type { MoteField } from './particleMotes';
import styles from './SubmitAura.module.css';

// Canvas numbers cannot read CSS tokens, so the field lives here: quick round the loader while it works.
const WORKING: MoteField = { mode: 'swirl', speed: 64, turbulence: 0.35, eddy: 220, density: 26, size: 1.6, life: 2.4 };

// The wait, alive (after Premlab's slide-to-submit): round the loader a rim turns, a halo breathes, motes circle, and
// light pools toward the bottom of the screen. Fades out as soon as the work finishes and the ring sweep takes over.
export function SubmitAura({ isWorking }: { isWorking: boolean }) {
  return <div className={styles.aura} data-working={isWorking ? '' : undefined} aria-hidden="true">
    <span className={styles.halo} />
    <span className={styles.rim} />
    <div className={styles.orbit}>
      <SubmitMotes field={WORKING} className={styles.motes} />
    </div>
  </div>;
}
