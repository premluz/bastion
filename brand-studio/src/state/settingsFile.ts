import {
  DEFAULT_SETTINGS,
  MATERIAL_FAMILIES,
  OPTICAL_TUNING_KEYS,
  STYLES,
  isVariantId,
  type Appearance,
  type CameraSettings,
  type GlowMode,
  type IntelligenceMode,
  type IntelligenceSettings,
  type MaterialFamily,
  type MaterialParams,
  type MotionStyle,
  type OpticalTuning,
  type VariantId,
} from '@bastion/monolith';
import { isStagePage, navigate } from '../routing';
import type { StagePage } from '../scene/Stage';
import { useAssembly } from './assemblyStore';
import { useCube } from './cubeStore';
import { useFractal } from './fractalStore';
import { useStudio, type StudioPreset, type StudioSettingsPatch } from './studioStore';

export interface StudioSettingsSnapshot {
  readonly version: 1;
  readonly page: StagePage;
  readonly preset: StudioPreset;
  readonly appearance: Appearance;
  readonly variant: VariantId;
  readonly material: MaterialParams;
  readonly intelligence: IntelligenceSettings;
  readonly camera: CameraSettings;
  readonly assembly: {
    readonly progress: number;
    readonly direction: 1 | -1;
    readonly duration: number;
    readonly playing: boolean;
  };
  readonly cube: {
    readonly count: number;
    readonly trials: number;
    readonly seed: number;
  };
  readonly fractal: {
    readonly levels: number;
    readonly granularity: number;
    readonly trials: number;
    readonly seed: number;
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const finiteNumber = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? v : undefined;
const bool = (v: unknown): boolean | undefined => (typeof v === 'boolean' ? v : undefined);
const isPreset = (v: unknown): v is StudioPreset =>
  v === 'light' || v === 'dark' || v === 'web-light' || v === 'web-dark';
const isAppearance = (v: unknown): v is Appearance => v === 'dark' || v === 'light';
const isGlowMode = (v: unknown): v is GlowMode => v === 'contained' || v === 'incandescent';
const isFamily = (v: unknown): v is MaterialFamily =>
  typeof v === 'string' && MATERIAL_FAMILIES.some((f) => f.id === v);
const isMode = (v: unknown): v is IntelligenceMode =>
  v === 'dormant' || v === 'thinking' || v === 'awakening';
const isStyle = (v: unknown): v is MotionStyle => typeof v === 'string' && v in STYLES;
const isDirection = (v: unknown): v is 1 | -1 => v === 1 || v === -1;

function parseMaterial(raw: Record<string, unknown>, current: MaterialParams): MaterialParams {
  // Full exports include `family`; start from defaults so omitted optional fields do not leak from prior state.
  const base: MaterialParams = 'family' in raw ? { ...DEFAULT_SETTINGS.material } : current;
  const optics: Partial<Record<keyof OpticalTuning, number>> = {};
  for (const key of OPTICAL_TUNING_KEYS) {
    const val = finiteNumber(raw[key]);
    if (val !== undefined) optics[key] = val;
    else if (base[key] !== undefined) optics[key] = base[key];
  }
  const translucency = 'translucency' in raw ? finiteNumber(raw.translucency) : base.translucency;
  const cornerRadius = 'cornerRadius' in raw ? finiteNumber(raw.cornerRadius) : base.cornerRadius;

  return {
    ...optics,
    family: isFamily(raw.family) ? raw.family : base.family,
    gloss: finiteNumber(raw.gloss) ?? base.gloss,
    ...(translucency !== undefined ? { translucency } : {}),
    spectral: finiteNumber(raw.spectral) ?? base.spectral,
    cutWidth: finiteNumber(raw.cutWidth) ?? base.cutWidth,
    roughness: finiteNumber(raw.roughness) ?? base.roughness,
    reflectance: finiteNumber(raw.reflectance) ?? base.reflectance,
    edge: finiteNumber(raw.edge) ?? base.edge,
    grainScale: finiteNumber(raw.grainScale) ?? base.grainScale,
    grainAmount: finiteNumber(raw.grainAmount) ?? base.grainAmount,
    core: finiteNumber(raw.core) ?? base.core,
    cutLight: finiteNumber(raw.cutLight) ?? base.cutLight,
    innerWallGlow: finiteNumber(raw.innerWallGlow) ?? base.innerWallGlow,
    spill: finiteNumber(raw.spill) ?? base.spill,
    diffusion: finiteNumber(raw.diffusion) ?? base.diffusion,
    absorption: finiteNumber(raw.absorption) ?? base.absorption,
    falloff: finiteNumber(raw.falloff) ?? base.falloff,
    glowMode: isGlowMode(raw.glowMode) ? raw.glowMode : base.glowMode,
    incandescence: finiteNumber(raw.incandescence) ?? base.incandescence,
    halo: finiteNumber(raw.halo) ?? base.halo,
    softCorners: bool(raw.softCorners) ?? base.softCorners,
    ...(cornerRadius !== undefined ? { cornerRadius } : {}),
    bodyLight: finiteNumber(raw.bodyLight) ?? base.bodyLight,
    paleWarmth: finiteNumber(raw.paleWarmth) ?? base.paleWarmth,
  };
}

function parseIntelligence(raw: Record<string, unknown>, current: IntelligenceSettings): IntelligenceSettings {
  return {
    mode: isMode(raw.mode) ? raw.mode : current.mode,
    style: isStyle(raw.style) ? raw.style : current.style,
    activity: finiteNumber(raw.activity) ?? current.activity,
    flowSpeed: finiteNumber(raw.flowSpeed) ?? current.flowSpeed,
    impulse: finiteNumber(raw.impulse) ?? current.impulse,
    paused: bool(raw.paused) ?? current.paused,
  };
}

export function buildStudioSnapshot(page: StagePage): StudioSettingsSnapshot {
  const studio = useStudio.getState();
  const assembly = useAssembly.getState();
  const cube = useCube.getState();
  const fractal = useFractal.getState();

  return {
    version: 1,
    page,
    preset: studio.preset,
    appearance: studio.appearance,
    variant: studio.variant,
    material: { ...studio.material },
    intelligence: { ...studio.intelligence },
    camera: { autoRotate: studio.autoRotate, rotationSpeed: studio.rotationSpeed },
    assembly: {
      progress: assembly.progress,
      direction: assembly.direction,
      duration: assembly.duration,
      playing: assembly.playing,
    },
    cube: { count: cube.count, trials: cube.trials, seed: cube.seed },
    fractal: {
      levels: fractal.levels,
      granularity: fractal.granularity,
      trials: fractal.trials,
      seed: fractal.seed,
    },
  };
}

export function serializeStudioSettings(page: StagePage): string {
  return `${JSON.stringify(buildStudioSnapshot(page), null, 2)}\n`;
}

export function applyStudioSettingsJson(jsonText: string): boolean {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return false;
  }
  if (!isRecord(parsed)) return false;

  const studio = useStudio.getState();
  const cameraRaw = isRecord(parsed.camera) ? parsed.camera : parsed;
  const autoRotate = bool(cameraRaw.autoRotate);
  const rotationSpeed = finiteNumber(cameraRaw.rotationSpeed);

  const patch: StudioSettingsPatch = {
    ...(isPreset(parsed.preset) ? { preset: parsed.preset } : {}),
    ...(isAppearance(parsed.appearance) ? { appearance: parsed.appearance } : {}),
    ...(typeof parsed.variant === 'string' && isVariantId(parsed.variant) ? { variant: parsed.variant } : {}),
    ...(isRecord(parsed.material) ? { material: parseMaterial(parsed.material, studio.material) } : {}),
    ...(isRecord(parsed.intelligence) ? { intelligence: parseIntelligence(parsed.intelligence, studio.intelligence) } : {}),
    ...(autoRotate !== undefined ? { autoRotate } : {}),
    ...(rotationSpeed !== undefined ? { rotationSpeed } : {}),
  };
  useStudio.getState().applySettings(patch);

  if (isRecord(parsed.cube)) {
    const count = finiteNumber(parsed.cube.count);
    const trials = finiteNumber(parsed.cube.trials);
    const seed = finiteNumber(parsed.cube.seed);
    useCube.getState().set({
      ...(count !== undefined ? { count } : {}),
      ...(trials !== undefined ? { trials } : {}),
      ...(seed !== undefined ? { seed } : {}),
    });
  }

  if (isRecord(parsed.fractal)) {
    const levels = finiteNumber(parsed.fractal.levels);
    const granularity = finiteNumber(parsed.fractal.granularity);
    const trials = finiteNumber(parsed.fractal.trials);
    const seed = finiteNumber(parsed.fractal.seed);
    useFractal.getState().set({
      ...(levels !== undefined ? { levels } : {}),
      ...(granularity !== undefined ? { granularity } : {}),
      ...(trials !== undefined ? { trials } : {}),
      ...(seed !== undefined ? { seed } : {}),
    });
  }

  if (typeof parsed.page === 'string' && isStagePage(parsed.page)) {
    navigate(parsed.page);
  }

  if (isRecord(parsed.assembly)) {
    const progress = finiteNumber(parsed.assembly.progress);
    const direction = isDirection(parsed.assembly.direction) ? parsed.assembly.direction : undefined;
    const duration = finiteNumber(parsed.assembly.duration);
    const playing = bool(parsed.assembly.playing);
    const assemblyPatch = {
      ...(progress !== undefined ? { progress } : {}),
      ...(direction !== undefined ? { direction } : {}),
      ...(duration !== undefined ? { duration } : {}),
      ...(playing !== undefined ? { playing } : {}),
    };
    useAssembly.getState().set(assemblyPatch);
    if (typeof window !== 'undefined') {
      window.setTimeout(() => useAssembly.getState().set(assemblyPatch), 0);
    }
  }

  return true;
}
