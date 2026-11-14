import { Environment, Lightformer } from '@react-three/drei';
import type { Appearance } from '../settings';
import { PALETTE } from '../brand/palette';
import type { AccentLight, AppearancePreset } from './appearance';
import { isMetalMaterial, isReferenceMaterial, type MaterialFamily } from './materialFamilies';

/** Low and in front, toward the camera's side: full on the left face, raking the right face and the top. */
const RAKE_POSITION = [3, 1.5, 7] as const;

/** A mirror face shows the environment texel for texel, so metals get a sharper one than the diffuse bodies need. */
const ENVIRONMENT_RESOLUTION = 256;
const METAL_ENVIRONMENT_RESOLUTION = 512;

/**
 * Narrow, bright softboxes against the dark room: metal reads through what it reflects, so each visible face gets a
 * strip whose edge falls across it, and the bevels pick the strips up as bright lines.
 */
const METAL_STRIPS: readonly AccentLight[] = [
  { color: PALETTE.edgeNeutralLight, intensity: 5, position: [-5, 3, 6], rotationY: Math.PI / 5, scale: [0.8, 11] },
  { color: PALETTE.edgeNeutralLight, intensity: 4, position: [7, 2, 4], rotationY: -Math.PI / 3, scale: [0.6, 10] },
  { color: PALETTE.edgeNeutralLight, intensity: 3, position: [-7, 5, -5], rotationY: Math.PI * 0.75, scale: [1.2, 9] },
  { color: PALETTE.edgeNeutralLight, intensity: 2.5, position: [5, 4, -7], rotationY: Math.PI, scale: [5, 0.7] },
  // The camera looks down on the cube, so its two side faces mirror the room below the horizon: these sit there. Each
  // face sees only about 12 degrees of the room, so a strip must lie within a few degrees of its mirror direction, and
  // stays narrow so it crosses the face as a band instead of filling it.
  { color: PALETTE.edgeNeutralLight, intensity: 2.5, position: [-6, -4.5, 6], rotationY: Math.PI * 0.75, scale: [0.5, 8] },
  { color: PALETTE.edgeNeutralLight, intensity: 1.8, position: [5.8, -5, -5.8], rotationY: -Math.PI / 4, scale: [0.5, 8] },
];

function studioAccents(family: MaterialFamily, preset: AppearancePreset): readonly AccentLight[] {
  if (isMetalMaterial(family)) return METAL_STRIPS;
  return isReferenceMaterial(family) ? [] : preset.accents;
}

interface StudioLightingProps {
  readonly appearance: Appearance;
  readonly preset: AppearancePreset;
  readonly family: MaterialFamily;
}

/** Large soft area lights only — no visible sources and no floor. */
export function StudioLighting({ appearance, preset, family }: StudioLightingProps) {
  return (
    <>
      <ambientLight intensity={preset.ambient} />
      <directionalLight position={[-3, 7, 4]} intensity={preset.key} />
      <directionalLight position={[6, 2, -2]} intensity={preset.fill} />
      {preset.rake > 0 && <directionalLight position={RAKE_POSITION} intensity={preset.rake} />}
      <Environment key={`${appearance}-${family}`} resolution={isMetalMaterial(family) ? METAL_ENVIRONMENT_RESOLUTION : ENVIRONMENT_RESOLUTION} frames={1} environmentIntensity={preset.environment}>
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
