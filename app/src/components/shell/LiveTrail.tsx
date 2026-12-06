import { ThinkingTrail } from '../trail/ThinkingTrail';
import { useTrailStore } from '../../engine/stores/trailStore';

/** The trail in flight, read from the store here so only this turn re-renders as its steps advance, not the whole transcript. */
export function LiveTrail() {
  const steps = useTrailStore((trail) => trail.steps);
  const activeIndex = useTrailStore((trail) => trail.activeIndex);
  const isComplete = useTrailStore((trail) => trail.isComplete);
  const elapsedMs = useTrailStore((trail) => trail.elapsedMs);
  const skip = useTrailStore((trail) => trail.skip);
  return <ThinkingTrail steps={steps} activeIndex={activeIndex} isComplete={isComplete} elapsedMs={elapsedMs} skip={skip} />;
}
