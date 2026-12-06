import type { HydratedScene, SceneNode } from '../contracts/scene';

/** How long the preparing step shows before its pane opens full screen. */
export const PANE_PREPARING_MS = 1400;
/** The beat between a scene's own preparing steps finishing and its pane opening. */
export const PANE_READY_BEAT_MS = 500;

const STEPS = 'thinking-findings';

const paneIndex = (scene: HydratedScene, type: string) => scene.layout.children?.findIndex((node) => node.type === type) ?? -1;

/** The scene's pane of this type, among its layout's own children. */
export function findPane(scene: HydratedScene, type: string): SceneNode | undefined {
  return scene.layout.children?.[paneIndex(scene, type)];
}

/** True when the scene already narrates its preparation right before the pane, so no step is added for it. */
export function hasPreparingStep(scene: HydratedScene, type: string): boolean {
  const index = paneIndex(scene, type);
  return index > 0 && scene.layout.children?.[index - 1]?.type === STEPS;
}

const preparingStep = (label: string): SceneNode => ({ id: 'pane-preparing', type: STEPS, props: { label,
  steps: [{ id: 'prepare', kind: 'retrieve', label: `${label}…`, durationMs: PANE_PREPARING_MS }], activeIndex: 0, isComplete: false } });

/**
 * A scene while its pane is shown full screen instead of in the thread (2026-12-03). 'seed': the pane is not in the
 * thread yet, a preparing step stands where it will be. 'cover': the pane is there, under the full screen. Either way
 * nothing after the pane is said until the full screen has gone.
 */
export function holdPane(scene: HydratedScene, type: string, hold: 'seed' | 'cover', label: string): HydratedScene {
  const children = scene.layout.children;
  const index = paneIndex(scene, type);
  const pane = children?.[index];
  if (!children || !pane) return scene;
  const held = hold === 'cover' ? [pane] : hasPreparingStep(scene, type) ? [] : [preparingStep(label)];
  return { ...scene, layout: { ...scene.layout, children: [...children.slice(0, index), ...held] } };
}
