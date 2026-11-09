import { StreamingText } from './StreamingText';

interface LabelRevealProps {
  text: string;
  durationMs: number;
}

// The units in the edge, the same as StreamingText's own default.
const EDGE_UNITS = 8;
const MIN_REVEAL_MS = 300;

// Streams a step's real label in the instant it settles, on the feathered StreamingText (2026-11-09, direct request:
// premlab's component in place of the three-run copy built here on 2026-10-20). The run is still the step's own
// durationMs, floored, and even: callers time their next beat from it (StreamedText, StreamingReply), so the speed is
// what makes the whole string, edge included, take exactly that long.
export function LabelReveal({ text, durationMs }: LabelRevealProps) {
  const units = Array.from(text).length + EDGE_UNITS;
  const speed = (units * 1000) / Math.max(durationMs, MIN_REVEAL_MS);
  return <StreamingText text={text} speed={speed} catchUp={false} edge={EDGE_UNITS} />;
}

export { prefersReducedMotion } from './reducedMotion';
