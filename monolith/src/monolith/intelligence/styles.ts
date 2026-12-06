import type { Vec3 } from '../geometry/vec';

/**
 * dormant — present, waiting. attention — something is unread. awakening — listening to the user.
 * thinking — working on it. responding — the answer is coming out.
 */
export type IntelligenceMode = 'dormant' | 'attention' | 'awakening' | 'thinking' | 'responding';

export const MODE_LABELS: Record<IntelligenceMode, string> = {
  dormant: 'Present',
  attention: 'Attention',
  awakening: 'Listening',
  thinking: 'Thinking',
  responding: 'Responding',
};

/** How the plasma inside the monolith moves. */
export type MotionStyle = 'drift' | 'currents' | 'convection' | 'synapse';

export interface ModeCharacter {
  readonly base: number;
  readonly motes: number;
  /** Tempo of all motion — plasma and travelling energy alike. */
  readonly tempo: number;
  /** Seconds per window in which at most one impulse may occur; 0 disables impulses. */
  readonly impulseWindow: number;
  readonly impulseChance: number;
  /** Multiplier on exterior spill: how much of the inner activity reaches the skin. */
  readonly exterior: number;
  /** Flowing light across the whole surface, independent of the cuts. */
  readonly veil: number;
  /** How strongly the plasma modulates the light (0 = even, 1 = deep swings). */
  readonly contrast: number;
  /** Multiplier on everything the object emits: states sit at clearly separate levels. */
  readonly level: number;
  /** A periodic rise above the level: its share, how narrow the peak is (1 = a breath, 8 = a brief beacon), and its period. */
  readonly swell: number;
  readonly swellFocus: number;
  readonly swellSeconds: number;
  /** Fronts of light leaving the core one after another: their strength and the seconds between them. */
  readonly ripple: number;
  readonly rippleSeconds: number;
}

const STEADY = { swell: 0, swellFocus: 1, swellSeconds: 3.5, ripple: 0, rippleSeconds: 1.5 } as const;
const QUIET = { motes: 0, impulseWindow: 0, impulseChance: 0, veil: 0, contrast: 0.3 } as const;

/**
 * States differ by behaviour, not only brightness, so they stay distinct at navigation size:
 * dormant is a still, low ember; attention is that ember with a brief, slow beacon; awakening is full, even light
 * that breathes; thinking sends points along the seams; responding sends fronts out from the core.
 * The three active states also carry a veil: plasma-shaped light that drifts over the skin near the cuts, so the lit
 * walls move and change shape instead of standing as even bands beside each seam.
 */
export const MODES: Record<IntelligenceMode, ModeCharacter> = {
  dormant: { ...QUIET, ...STEADY, base: 0.24, tempo: 0.25, exterior: 0.5, level: 1 },
  attention: { ...QUIET, ...STEADY, base: 0.24, tempo: 0.25, exterior: 0.5, level: 1.25, swell: 0.7, swellFocus: 8, swellSeconds: 5 },
  awakening: { ...QUIET, ...STEADY, base: 0.38, tempo: 1.1, exterior: 1.2, level: 1.8, swell: 0.4, veil: 0.5, contrast: 0.5 },
  thinking: { ...QUIET, ...STEADY, base: 0.4, tempo: 2.6, exterior: 1, level: 1.5, veil: 1.2, contrast: 0.75 },
  responding: { ...QUIET, ...STEADY, base: 0.4, tempo: 1.1, exterior: 1, level: 1.7, ripple: 2.2, veil: 0.8, contrast: 0.6 },
};

export interface StyleCharacter {
  readonly tempo: number;
  /** Advection of the plasma per unit of drift time, in world units. */
  readonly flow: Vec3;
  /** 0 = round forms, 1 = forms drawn out into streams along the flow. */
  readonly stretch: number;
  /** Plasma frequency in world units; higher = smaller, busier forms. */
  readonly scale: number;
  /** Gaussian spread of each travelling concentration. */
  readonly moteSpread: number;
  readonly moteGain: number;
}

export const STYLES: Record<MotionStyle, StyleCharacter> = {
  drift: { tempo: 1, flow: [0, 0.12, 0], stretch: 0, scale: 0.5, moteSpread: 0.16, moteGain: 1 },
  currents: { tempo: 1.5, flow: [0.55, 0.1, 0.3], stretch: 0.65, scale: 0.55, moteSpread: 0.14, moteGain: 1 },
  convection: { tempo: 1.1, flow: [0, 0.7, 0], stretch: 0.35, scale: 0.6, moteSpread: 0.18, moteGain: 0.9 },
  synapse: { tempo: 2, flow: [0, 0, 0], stretch: 0, scale: 0.85, moteSpread: 0.07, moteGain: 1.6 },
};

export const STYLE_LABELS: Record<MotionStyle, string> = {
  drift: 'Drift',
  currents: 'Currents',
  convection: 'Convection',
  synapse: 'Synapse',
};
