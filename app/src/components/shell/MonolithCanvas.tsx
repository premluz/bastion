import { useMemo } from 'react';
import { BastionMonolith, type MonolithState } from '@bastion/monolith';
import { useMonolithFamily } from './MonolithFamilyContext';
import type { AssemblyClock } from './useAssemblyClock';
import { useMonolithAccent } from './useMonolithAccent';
import { MONOLITH_ORB_STATES, monolithOrbState, type MonolithOrbMood } from './monolithOrbStates';
import { dockCubeTurn } from './dockCubeTurn';

const COMPOSITION = { kind: 'monolith', variant: 'chevron-keystone' } as const;
// Cube assembly rotates the signature monolith pieces rather than replacing their cuts.
const CUBE_COMPOSITION = { ...COMPOSITION, assembly: 'cube' } as const;
// Thin moving cuts need subpixel coverage even on a 1× display; the tiny canvas can afford supersampling.
const RENDER_PIXEL_RATIO = 4;
const MAX_PIXEL_RATIO = 3;

interface MonolithCanvasProps {
  mood: MonolithOrbMood;
  appearance: 'dark' | 'light';
  /** Camera zoom. The canvas is larger than the box it represents, so its glow has room to fade. */
  framing: number;
  paused?: boolean;
  /** Plays the assembly once, driven by the host; omit for the finished monolith. */
  assembly?: AssemblyClock;
  turnWithDock?: boolean;
  cubeAssembly?: boolean;
}

// Default export: this is the lazy-loaded half (three.js and the renderer), kept out of the main bundle.
// Transparent: nothing sits under the monolith, and its glow adds light over whatever is behind.
export default function MonolithCanvas({ mood, appearance, framing, paused = false, assembly, turnWithDock = false, cubeAssembly = false }: MonolithCanvasProps) {
  const accent = useMonolithAccent();
  const family = useMonolithFamily();
  // Every state in the family the shell asks for (Black Carbon on the tabs home); the calibrated light channels stay as they are.
  const states = useMemo(() => family === undefined ? MONOLITH_ORB_STATES
    : Object.fromEntries(Object.entries(MONOLITH_ORB_STATES).map(([name, state]): [string, MonolithState] => [name, { ...state, material: { ...state.material, family } }])), [family]);
  const sequence = assembly === undefined ? {} : { sequence: cubeAssembly ? 'shape-to-shape' as const : 'assemble' as const, progress: assembly.progress, onFrame: assembly.onFrame };
  const rotation = turnWithDock ? { rotationY: dockCubeTurn } : {};
  const resolution = turnWithDock ? { pixelRatio: RENDER_PIXEL_RATIO } : { maxPixelRatio: MAX_PIXEL_RATIO };
  return (
    <BastionMonolith
      composition={cubeAssembly ? CUBE_COMPOSITION : COMPOSITION}
      appearance={appearance}
      accent={accent}
      states={states}
      state={monolithOrbState(mood, appearance)}
      quality="high"
      interactive={false}
      framing={framing}
      paused={paused}
      transparent
      {...sequence}
      {...rotation}
      {...resolution}
    />
  );
}
