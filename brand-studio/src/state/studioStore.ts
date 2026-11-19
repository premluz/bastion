import { WEB_LIGHT_DEFAULT, monolithOrbLightForMode, monolithOrbStateForMode, type IntelligenceMode, type Appearance, type IntelligenceSettings, type MaterialParams, type VariantId } from '@bastion/monolith';
import { create } from 'zustand';

// Prem's Chevron Slip dark settings (2026-11-16) are the studio default: the calibrated resting light in Black Carbon, on 06.
const DEFAULT_VARIANT: VariantId = 'chevron-keystone';
const DEFAULT_FAMILY = 'carbon';

export type StudioPreset = 'light' | 'dark' | 'web-light' | 'web-dark';

export type StudioSettingsPatch = Partial<{
  readonly preset: StudioPreset;
  readonly variant: VariantId;
  readonly appearance: Appearance;
  readonly material: MaterialParams;
  readonly intelligence: IntelligenceSettings;
  readonly autoRotate: boolean;
  readonly rotationSpeed: number;
}>;

function profileSettings(preset: StudioPreset): {
  appearance: Appearance;
  material: MaterialParams;
  intelligence: IntelligenceSettings;
} {
  const appearance: Appearance = preset === 'light' || preset === 'web-light' ? 'light' : 'dark';
  return { appearance, ...WEB_LIGHT_DEFAULT, material: { ...WEB_LIGHT_DEFAULT.material, family: DEFAULT_FAMILY } };
}

export type { Appearance, GlowMode, IntelligenceSettings, MaterialParams } from '@bastion/monolith';

interface StudioState {
  readonly preset: StudioPreset;
  readonly variant: VariantId;
  readonly appearance: Appearance;
  readonly material: MaterialParams;
  readonly intelligence: IntelligenceSettings;
  readonly autoRotate: boolean;
  readonly rotationSpeed: number;
  readonly setVariant: (variant: VariantId) => void;
  readonly setPreset: (preset: StudioPreset) => void;
  readonly setAppearance: (appearance: Appearance) => void;
  readonly setMaterial: (patch: Partial<MaterialParams>) => void;
  readonly setIntelligence: (patch: Partial<IntelligenceSettings>) => void;
  /** Switches state: only that state's light channels load; geometry, surface and optics stay as tuned. */
  readonly setMode: (mode: IntelligenceMode) => void;
  /** Back to the calibrated app state for the current mode — everything, including geometry and surface. */
  readonly resetLight: () => void;
  readonly setAutoRotate: (autoRotate: boolean) => void;
  readonly setRotationSpeed: (speed: number) => void;
  readonly applySettings: (patch: StudioSettingsPatch) => void;
}

export const useStudio = create<StudioState>((set) => ({
  preset: 'dark',
  variant: DEFAULT_VARIANT,
  ...profileSettings('dark'),
  autoRotate: false,
  rotationSpeed: 0.6,
  setVariant: (variant) => set({ variant }),
  setPreset: (preset) => set({ preset, variant: DEFAULT_VARIANT, ...profileSettings(preset) }),
  setAppearance: (appearance) => set((state) => {
    const preset = state.preset.startsWith('web-') ? (appearance === 'light' ? 'web-light' : 'web-dark') : appearance;
    return state.preset.startsWith('web-') ? { preset, ...profileSettings(preset) } : { preset, appearance };
  }),
  setMaterial: (patch) => set((s) => ({ material: { ...s.material, ...patch } })),
  setIntelligence: (patch) => set((s) => ({ intelligence: { ...s.intelligence, ...patch } })),
  setMode: (mode) => set((s) => ({
    material: { ...s.material, ...monolithOrbLightForMode(mode) },
    intelligence: { ...s.intelligence, mode },
  })),
  resetLight: () => set((state) => monolithOrbStateForMode(state.intelligence.mode)),
  setAutoRotate: (autoRotate) => set({ autoRotate }),
  setRotationSpeed: (rotationSpeed) => set({ rotationSpeed }),
  applySettings: (patch) => set(patch),
}));
