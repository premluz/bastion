import { smootherstep } from '../assembly/timeline';

/**
 * Moments are one-shot events played over whatever state is active — they are not states.
 * tap: the object acknowledges a press at once. notify: light runs out from the core through every seam.
 * done: light gathers back into the core and the object holds a beat brighter as it lands.
 */
export type MonolithMoment = 'tap' | 'notify' | 'done';

export const MOMENT_LABELS: Record<MonolithMoment, string> = { tap: 'Tap', notify: 'Notify', done: 'Done' };

/** Distance from the core that covers every seam end of the cube. */
export const SEAM_REACH = 3.6;

export const MOMENTS = {
  tap: { seconds: 0.4, lift: 0.9 },
  notify: { seconds: 0.7, gain: 9, lift: 0.8 },
  done: { seconds: 1.2, gain: 6, lift: 0.6 },
} as const satisfies Record<MonolithMoment, { seconds: number; lift: number; gain?: number }>;

export interface PlayingMoment {
  readonly kind: MonolithMoment;
  readonly age: number;
}

export interface MomentLight {
  /** A front of light at this distance from the core, this strong. */
  readonly radius: number;
  readonly strength: number;
  /** Added share of brightness over the whole object. */
  readonly lift: number;
}

const NONE: MomentLight = { radius: 0, strength: 0, lift: 0 };

const envelope = (u: number, rise: number, fall: number): number =>
  smootherstep(u / rise) * (1 - smootherstep((u - (1 - fall)) / fall));

/** `still` (reduced motion): nothing travels, so notify and done become a single step in brightness. */
export function momentLight(playing: PlayingMoment | null, strength: number, still: boolean): MomentLight {
  if (playing === null) return NONE;
  const u = playing.age / MOMENTS[playing.kind].seconds;
  if (u < 0 || u >= 1) return NONE;
  if (playing.kind === 'tap') return { ...NONE, lift: MOMENTS.tap.lift * envelope(u, 0.2, 0.7) };
  const spec = MOMENTS[playing.kind];
  const shape = envelope(u, 0.15, 0.2);
  if (still) return { ...NONE, lift: spec.lift * shape };
  if (playing.kind === 'notify') return { radius: SEAM_REACH * u, strength: spec.gain * strength * shape, lift: 0 };
  return { radius: SEAM_REACH * (1 - u), strength: spec.gain * strength * shape, lift: spec.lift * envelope(u, 0.75, 0.2) };
}
