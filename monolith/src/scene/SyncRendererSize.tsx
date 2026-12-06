import { useFrame, useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { Vector2, type WebGLRenderer } from 'three';

const actualSize = new Vector2();

function syncSize(gl: WebGLRenderer, width: number, height: number): void {
  if (width <= 0 || height <= 0) return;
  gl.getSize(actualSize);
  if (actualSize.width !== width || actualSize.height !== height) {
    gl.setSize(width, height);
  }
}

/**
 * Keeps the WebGLRenderer aligned with react-three-fiber's measured container size.
 * Workaround for @react-three/postprocessing 3.2.2 sharing a module-level `glSize`
 * scratch vector between render and EffectComposer's mount effect: when multiple
 * canvases mount together, the last canvas to render overwrites `glSize` and resizes
 * the other renderers to its dimensions. Runs after EffectComposer's effect and at
 * frame priority 0 (before EffectComposer at 1) so the composer re-syncs before drawing.
 */
export function SyncRendererSize() {
  const gl = useThree((s) => s.gl);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);

  useEffect(() => {
    syncSize(gl, width, height);
  }, [gl, width, height]);

  useFrame(({ gl: renderer, size }) => {
    syncSize(renderer, size.width, size.height);
  });

  return null;
}
