import { SubmitMotes } from './SubmitMotes';
import type { MoteField } from './particleMotes';
import styles from './SubmitAura.module.css';

// Canvas numbers cannot read CSS tokens, so the fields' live here: quick round the loader while it works, slow once settled.
const ORBIT = { mode: 'swirl', turbulence: 0.35, eddy: 220, density: 26, size: 1.6, life: 2.4 } as const;
const WORKING: MoteField = { ...ORBIT, speed: 64 };
const SETTLED: MoteField = { ...ORBIT, speed: 24 };

// The wait, alive (after Premlab's slide-to-submit): round the loader a rim turns, a halo breathes, motes circle, and
// light pools toward the bottom of the screen. It quickens while the work runs and settles on the check.
export function SubmitAura({ isWorking }: { isWorking: boolean }) {
  // The motes are remounted as the work ends, so they take up the colour everything else has turned to.
  return <div className={styles.aura} data-working={isWorking ? '' : undefined} aria-hidden="true">
    <span className={styles.halo} />
    <span className={styles.rim} />
    <div className={styles.orbit}>
      <SubmitMotes key={isWorking ? 'working' : 'settled'} field={isWorking ? WORKING : SETTLED} className={styles.motes} />
    </div>
  </div>;
}
