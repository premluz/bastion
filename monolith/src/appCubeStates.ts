import { DEFAULT_CUT_WIDTH, DEFAULT_SETTINGS, type MonolithSettings } from './settings';
import type { MonolithState } from './states';
import type { IntelligenceMode } from './monolith/intelligence/styles';

// Prem's calibrated Studio defaults (2026-11-09): one material for both appearances.
// Only the light channels below differ between dormant and active.
const CUBE_MATERIAL = {
  ...DEFAULT_SETTINGS.material,
  gloss: 1, translucency: 0.59, spectral: 1,
  cornerRadius: 0, cutWidth: DEFAULT_CUT_WIDTH, roughness: 1, reflectance: 0.45, edge: 0.39,
  grainScale: 2400, grainAmount: 0.95,
  opticalThickness: 0.25, attenuationDistance: 0.5, filmDepth: 0.5, dispersion: 2.45,
  glowMode: 'contained', diffusion: 0.15, absorption: 0.6, falloff: 2,
} as const;
// Light and seam channels per state. The states differ by behaviour (see MODES), so each stays legible at navigation size:
// present is a still, even ember (attention adds a slow beacon); awake is full, even light that breathes;
// thinking sends sharp points along the seams; responding keeps even seams and sends fronts out from the core.
// The active states also light the skin beside the cuts: at logo size the seams alone did not read as "on". That light is
// the mode's moving veil (see MODES), not spill: strong spill drew straight, even bands along every seam.
// Working is the brightest of the three, so the assistant's logo is unmistakably busy.
const DORMANT_LIGHT = {
  core: 0.22, cutLight: 1, innerWallGlow: 0.59, spill: 0.02, bodyLight: 0, halo: 0.3,
  seamSpeed: 0, hotspotFocus: 1, hotspotIntensity: 0, beamWidth: 1,
} as const;
const THINKING_LIGHT = {
  core: 0.45, cutLight: 1, innerWallGlow: 0.8, spill: 0.08, bodyLight: 0, halo: 0.35,
  seamSpeed: 2, hotspotFocus: 2, hotspotIntensity: 1.6, beamWidth: 0.8,
} as const;
const AWAKENING_LIGHT = {
  core: 0.36, cutLight: 1, innerWallGlow: 0.7, spill: 0.06, bodyLight: 0, halo: 0.2,
  seamSpeed: 0, hotspotFocus: 1, hotspotIntensity: 0, beamWidth: 1,
} as const;
const RESPONDING_LIGHT = {
  core: 0.4, cutLight: 1, innerWallGlow: 0.7, spill: 0.08, bodyLight: 0, halo: 0.3,
  seamSpeed: 0, hotspotFocus: 1, hotspotIntensity: 0, beamWidth: 1,
} as const;
const CUBE_INTELLIGENCE = { ...DEFAULT_SETTINGS.intelligence, mode: 'thinking', style: 'currents', activity: 0.25, flowSpeed: 0.18, impulse: 0.4 } as const;
const DORMANT_MATERIAL = { ...CUBE_MATERIAL, ...DORMANT_LIGHT } as const;

/** Studio's resting profile and the app's resting cube (both appearances) share one calibrated default. */
export const WEB_LIGHT_DEFAULT = {
  material: DORMANT_MATERIAL,
  intelligence: { ...CUBE_INTELLIGENCE, mode: 'dormant' },
} as const satisfies Pick<MonolithSettings, 'material' | 'intelligence'>;

const stateFor = <Mode extends IntelligenceMode, Light extends object>(mode: Mode, light: Light) =>
  ({ intelligence: { ...CUBE_INTELLIGENCE, mode }, material: { ...CUBE_MATERIAL, ...light } }) as const;
const ATTENTION = stateFor('attention', DORMANT_LIGHT);
const ACTIVE_LANDING = stateFor('awakening', AWAKENING_LIGHT);
const ACTIVE_WORKING = stateFor('thinking', THINKING_LIGHT);
const RESPONDING = stateFor('responding', RESPONDING_LIGHT);

// Shared by the app embed and Studio so their starting material and intelligence values cannot drift.
export const MONOLITH_ORB_STATES = {
  rest: WEB_LIGHT_DEFAULT,
  attention: ATTENTION,
  landing: ACTIVE_LANDING,
  working: ACTIVE_WORKING,
  responding: RESPONDING,
  restLight: WEB_LIGHT_DEFAULT,
  attentionLight: ATTENTION,
  landingLight: ACTIVE_LANDING,
  workingLight: ACTIVE_WORKING,
  respondingLight: RESPONDING,
} as const satisfies Record<string, MonolithState>;

/** rest — present; attention — something unread; landing — listening; working — thinking; responding — answering. */
export type MonolithOrbMood = 'rest' | 'attention' | 'landing' | 'working' | 'responding';

const MOOD_FOR_MODE = {
  dormant: 'rest', attention: 'attention', awakening: 'landing', thinking: 'working', responding: 'responding',
} as const satisfies Record<IntelligenceMode, MonolithOrbMood>;

/** Studio's state picker loads the full app state it stands for, so what is tuned there is what the app shows. */
export function monolithOrbStateForMode(mode: IntelligenceMode): Pick<MonolithSettings, 'material' | 'intelligence'> {
  return MONOLITH_ORB_STATES[MOOD_FOR_MODE[mode]];
}

const LIGHT_FOR_MODE = {
  dormant: DORMANT_LIGHT, attention: DORMANT_LIGHT, awakening: AWAKENING_LIGHT, thinking: THINKING_LIGHT, responding: RESPONDING_LIGHT,
} as const satisfies Record<IntelligenceMode, object>;

/** Only what a state owns — its light channels. Geometry, surface and optics stay as tuned when the state changes. */
export function monolithOrbLightForMode(mode: IntelligenceMode): (typeof LIGHT_FOR_MODE)[IntelligenceMode] {
  return LIGHT_FOR_MODE[mode];
}

export function monolithOrbState(mood: MonolithOrbMood, appearance: 'dark' | 'light'): keyof typeof MONOLITH_ORB_STATES {
  return appearance === 'light' ? `${mood}Light` : mood;
}
