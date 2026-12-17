// Pure container-transform geometry for PaneStage: display-concentric rounded clip keyframes and proportional chrome sink.

export interface StageBox {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

const insetAt = (edges: readonly [number, number, number, number], radius: number) =>
  `inset(${edges.map((edge) => `${edge}px`).join(' ')} round ${radius}px)`;

/** Parses a CSS time token in either milliseconds ("550ms") or minified seconds (".55s") into milliseconds. */
export function parseDurationMs(raw: string): number {
  const trimmed = raw.trim();
  const value = Number.parseFloat(trimmed);
  if (!Number.isFinite(value)) throw new Error(`Pane stage duration "${raw}" is not numeric`);
  return trimmed.endsWith('ms') ? value : trimmed.endsWith('s') ? value * 1000 : value;
}

/** Clamps a CSS corner radius to the pane's true geometric arc so pill tokens (9999px) never overshoot during interpolation. */
export function resolvedCornerRadius(rawCornerPx: number, widthPx: number, heightPx: number): number {
  const half = Math.min(widthPx, heightPx) / 2;
  return rawCornerPx > 0 ? Math.min(rawCornerPx, half) : half;
}

/** Three-keyframe container-transform clip (Apple fluid-sheet / Material 3 container transform):
 *  at rest (offset 0 on close, 1 on open) corners are 0px so the rectangular viewport has no corner gap; within `lead`
 *  of leaving the frame edges, corners round to `openRadiusPx` while all four edges travel linearly in eased progress
 *  (zero velocity kink), then glide from `openRadiusPx` to the target pane's radius. */
export function containerClipKeyframes(
  frame: StageBox,
  target: StageBox,
  scale: number,
  targetCornerPx: number,
  openRadiusPx: number,
  lead: number,
  direction: 'open' | 'close',
): Keyframe[] {
  const unit = scale || 1;
  const edges: [number, number, number, number] = [
    (target.top - frame.top) / unit,
    (frame.right - target.right) / unit,
    (frame.bottom - target.bottom) / unit,
    (target.left - frame.left) / unit,
  ];
  const paneRadius = resolvedCornerRadius(targetCornerPx / unit, target.width / unit, target.height / unit);
  const outerRadius = Math.max(paneRadius, openRadiusPx);
  const shoulderEdges: [number, number, number, number] = [
    edges[0] * lead,
    edges[1] * lead,
    edges[2] * lead,
    edges[3] * lead,
  ];
  const fullScreen = insetAt([0, 0, 0, 0], 0);
  const shoulder = insetAt(shoulderEdges, outerRadius);
  const landed = insetAt(edges, paneRadius);
  return direction === 'close'
    ? [{ clipPath: fullScreen, offset: 0 }, { clipPath: shoulder, offset: lead }, { clipPath: landed, offset: 1 }]
    : [{ clipPath: landed, offset: 0 }, { clipPath: shoulder, offset: 1 - lead }, { clipPath: fullScreen, offset: 1 }];
}

/** Maps a piece of non-shared chrome proportionally into the target box along each axis while scaling uniformly by the
 *  geometric mean, so headers and footers ("Done") stay inside the shrinking rounded clip and are never sliced in half. */
export function chromeSinkTransform(frame: StageBox, target: StageBox, box: StageBox, scale: number): string {
  const unit = scale || 1;
  const xRatio = target.width / frame.width;
  const yRatio = target.height / frame.height;
  const ratio = Math.sqrt(xRatio * yRatio);
  const centre = (rect: StageBox) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  const [from, screen, to] = [centre(box), centre(frame), centre(target)];
  const x = (to.x + (from.x - screen.x) * xRatio - from.x) / unit;
  const y = (to.y + (from.y - screen.y) * yRatio - from.y) / unit;
  return `translate(${x}px, ${y}px) scale(${ratio})`;
}
