import { DEFAULT_SETTINGS, type MonolithSettings } from './settings';
import type { MonolithState } from './states';
import type { IntelligenceMode } from './monolith/intelligence/styles';

// Prem's calibrated Studio defaults (2026-11-09): one material for both appearances.
// Only the light channels below differ between dormant and active.
const CUBE_MATERIAL = {
  ...DEFAULT_SETTINGS.material,
  gloss: 1, translucency: 0.59, spectral: 1,
  cornerRadius: 0, cutWidth: 0.07, roughness: 1, reflectance: 0.45, edge: 0.39,
  grainScale: 2400, grainAmount: 0.95,
  opticalThickness: 0.25, attenuationDistance: 0.5, filmDepth: 0.5, dispersion: 2.45,
  glowMode: 'contained', halo: 0.46, core: 0.22, diffusion: 0.15, absorption: 0.6, falloff: 2,
} as const;
// Light and seam channels per state. Thinking is the strongest; awakening sits halfway between rest and thinking.
const DORMANT_LIGHT = {
  core: 0.22, cutLight: 1, innerWallGlow: 0.59, spill: 0.02, bodyLight: 0,
  seamSpeed: 1.1, hotspotFocus: 1.2, hotspotIntensity: 0.35, beamWidth: 2,
} as const;
const THINKING_LIGHT = {
  core: 0.44, cutLight: 0.09, innerWallGlow: 0.62, spill: 0.17, bodyLight: 0.69,
  seamSpeed: 1.05, hotspotFocus: 0.25, hotspotIntensity: 0.5, beamWidth: 0.25,
} as const;
const AWAKENING_LIGHT = {
  core: 0.33, cutLight: 0.545, innerWallGlow: 0.605, spill: 0.095, bodyLight: 0.345,
  seamSpeed: 1.075, hotspotFocus: 0.725, hotspotIntensity: 0.425, beamWidth: 1.125,
} as const;
const CUBE_INTELLIGENCE = { ...DEFAULT_SETTINGS.intelligence, mode: 'thinking', style: 'currents', activity: 0.25, flowSpeed: 0.18, impulse: 0.4 } as const;
const DORMANT_MATERIAL = { ...CUBE_MATERIAL, ...DORMANT_LIGHT } as const;

/** Studio's resting profile and the app's resting cube (both appearances) share one calibrated default. */
export const WEB_LIGHT_DEFAULT = {
  material: DORMANT_MATERIAL,
  intelligence: { ...CUBE_INTELLIGENCE, mode: 'dormant' },
} as const satisfies Pick<MonolithSettings, 'material' | 'intelligence'>;

// Activity and style scale exterior spill and the surface veil, so active moods keep Studio's calibrated intelligence.
// Each app mood is one of Studio's three intelligence modes: rest = dormant, landing = awakening, working = thinking.
const ACTIVE_LANDING = { intelligence: { ...CUBE_INTELLIGENCE, mode: 'awakening' }, material: { ...CUBE_MATERIAL, ...AWAKENING_LIGHT } } as const;
const ACTIVE_WORKING = { intelligence: CUBE_INTELLIGENCE, material: { ...CUBE_MATERIAL, ...THINKING_LIGHT } } as const;

// Shared by the app embed and Studio so their starting material and intelligence values cannot drift.
export const MONOLITH_ORB_STATES = {
  rest: WEB_LIGHT_DEFAULT,
  landing: ACTIVE_LANDING,
  working: ACTIVE_WORKING,
  restLight: WEB_LIGHT_DEFAULT,
  landingLight: ACTIVE_LANDING,
  workingLight: ACTIVE_WORKING,
} as const satisfies Record<string, MonolithState>;

export type MonolithOrbMood = 'rest' | 'landing' | 'working';

const MOOD_FOR_MODE = { dormant: 'rest', awakening: 'landing', thinking: 'working' } as const satisfies Record<IntelligenceMode, MonolithOrbMood>;

/** Studio's mode buttons load the full app state they stand for, so what is tuned there is what the app shows. */
export function monolithOrbStateForMode(mode: IntelligenceMode): Pick<MonolithSettings, 'material' | 'intelligence'> {
  return MONOLITH_ORB_STATES[MOOD_FOR_MODE[mode]];
}

export function monolithOrbState(mood: MonolithOrbMood, appearance: 'dark' | 'light'): keyof typeof MONOLITH_ORB_STATES {
  return appearance === 'light' ? `${mood}Light` : mood;
}
