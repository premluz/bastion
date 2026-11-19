import { createRoot } from 'react-dom/client';
import { useCallback, useRef, useState } from 'react';
import { BastionMonolith, MATERIAL_FAMILIES, MONOLITH_ORB_STATES } from '@bastion/monolith';
import './material-check.css';

const SETTLE_FRAMES = 24;
const DETACHED_PROGRESS = 0.32;
const query = new URLSearchParams(location.search);
const motion = query.has('motion');
const captureFrames = query.has('later') ? SETTLE_FRAMES * 4 : SETTLE_FRAMES;
const family = MATERIAL_FAMILIES.find((item) => item.id === query.get('family'))?.id;
if (family === undefined) throw new Error('Material validation requires a registered family');
const appearance = query.get('appearance') === 'dark' ? 'dark' : 'light';
const innerWallGlow = Number(query.get('inner') ?? 0);
if (!Number.isFinite(innerWallGlow)) throw new Error('Material validation: "inner" must be a number');
// `radius=<model units>` rounds the edges as real geometry; 0 keeps the square silhouette with its shaded bevel.
const cornerRadius = Number(query.get('radius') ?? 0);
if (!Number.isFinite(cornerRadius)) throw new Error('Material validation: "radius" must be a number');
const material = { family, innerWallGlow, cornerRadius, halo: 0, bodyLight: 0.52, cutLight: query.has('unlit') ? 0 : 0.82 };
// `orb=<state>` shows one of the app's calibrated states (rest, attention, landing, working, responding) as the app would.
const orb = query.get('orb');
if (orb !== null && !(orb in MONOLITH_ORB_STATES)) throw new Error(`Material validation: unknown orb state "${orb}"`);
const orbState = orb === null ? {} : { states: MONOLITH_ORB_STATES, state: orb };
const composition = { kind: 'monolith', variant: query.has('alternate') ? 'double-straight' : 'step-angle' } as const;

function MaterialCheck() {
  const frames = useRef(0);
  const [ready, setReady] = useState(false);
  const tick = useCallback(() => {
    frames.current += 1;
    if (frames.current === captureFrames) setReady(true);
  }, []);
  return <main data-ready={ready} data-progress={query.has('open') ? DETACHED_PROGRESS : 1}>
    <BastionMonolith composition={composition} appearance={appearance} interactive={false}
      sequence={query.has('open') ? 'assemble' : 'rest'} progress={DETACHED_PROGRESS}
      settings={{ material, intelligence: { paused: !motion, activity: 0.8, impulse: 0, flowSpeed: 0.6 } }}
      transition="immediate" maxPixelRatio={1} onFrame={tick} paused={ready} {...orbState} />
  </main>;
}

const root = document.getElementById('root');
if (root === null) throw new Error('Material validation root missing');
createRoot(root).render(<MaterialCheck />);
