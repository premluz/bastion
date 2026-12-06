// The settled trail's one line, the same on every answer (2026-12-01, direct feedback: "Thought for 3s", replacing
// "5 reasoning steps · 4.4s"): whole seconds, never under one, so a quick answer does not read "Thought for 0s".
export function thoughtForLabel(elapsedMs: number) {
  return `Thought for ${Math.max(1, Math.round(elapsedMs / 1000))}s`;
}
