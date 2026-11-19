import { Environment, Lightformer } from '@react-three/drei';
import type { Appearance } from '../settings';
import type { AccentLight, AppearancePreset } from './appearance';
import studioUrl from './studio.hdr?url';
import { isMetalMaterial, isReferenceMaterial, type MaterialFamily } from './materialFamilies';

/** Low and in front, toward the camera's side: full on the left face, raking the right face and the top. */
const RAKE_POSITION = [3, 1.5, 7] as const;

const ENVIRONMENT_RESOLUTION = 256;

function studioAccents(family: MaterialFamily, preset: AppearancePreset): readonly AccentLight[] {
  return isReferenceMaterial(family) ? [] : preset.accents;
}

interface StudioLightingProps {
  readonly appearance: Appearance;
  readonly preset: AppearancePreset;
  readonly family: MaterialFamily;
}

/** Large soft area lights only — no visible sources and no floor. */
export function StudioLighting({ appearance, preset, family }: StudioLightingProps) {
  // Metal reads through what it mirrors, so it gets the baked soft studio (blender/studio_env.py) instead of flat panels.
  if (isMetalMaterial(family)) return <Environment key={family} files={studioUrl} environmentIntensity={preset.environment} />;
  return (
    <>
      <ambientLight intensity={preset.ambient} />
      <directionalLight position={[-3, 7, 4]} intensity={preset.key} />
      <directionalLight position={[6, 2, -2]} intensity={preset.fill} />
      {preset.rake > 0 && <directionalLight position={RAKE_POSITION} intensity={preset.rake} />}
      <Environment key={`${appearance}-${family}`} resolution={ENVIRONMENT_RESOLUTION} frames={1} environmentIntensity={preset.environment}>
        {preset.room !== null && <color attach="background" args={[preset.room]} />}
        <Lightformer form="rect" intensity={2.2} position={[0, 7, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
        <Lightformer form="rect" intensity={1.1} position={[-7, 1.5, 4]} rotation-y={Math.PI / 2.6} scale={[8, 5, 1]} />
        <Lightformer form="rect" intensity={0.7} position={[7, 0.5, -2]} rotation-y={-Math.PI / 2} scale={[6, 4, 1]} />
        <Lightformer form="rect" intensity={1.3} position={[-3, 2, 9]} scale={[9, 6, 1]} />
        <Lightformer form="rect" intensity={0.55} position={[9, 1, -3]} rotation-y={Math.PI / 2} scale={[9, 6, 1]} />
        <Lightformer form="rect" intensity={0.35} position={[0, -6, 0]} rotation-x={-Math.PI / 2} scale={[10, 10, 1]} />
        {studioAccents(family, preset).map((accent) => (
          <Lightformer
            key={`${accent.color}-${accent.position.join()}`}
            form="rect"
            color={accent.color}
            intensity={accent.intensity}
            position={[...accent.position]}
            rotation-y={accent.rotationY}
            scale={[...accent.scale, 1]}
          />
        ))}
      </Environment>
    </>
  );
}
