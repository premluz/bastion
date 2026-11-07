import { scaleLinear } from 'd3-scale';
import { curveMonotoneX, line as d3line } from 'd3-shape';
import styles from './TotalTrend.module.css';

// The drawing's own coordinate space; the SVG stretches it over its box and keeps the stroke's width (non-scaling-stroke).
const VIEW_WIDTH = 100;
const VIEW_HEIGHT = 40;

export interface TotalTrendProps {
  /** The total's recent values, oldest first. */
  values: readonly number[];
  isUp: boolean;
}

// A quiet trend beside the home's total (2026-11-07, direct feedback with a reference): a thin line rising toward the
// screen's edge, over a soft glow in the trend's own colour. Decoration for the figure beside it, so hidden from readers.
export function TotalTrend({ values, isUp }: TotalTrendProps) {
  if (values.length < 2) return null;
  const x = scaleLinear().domain([0, values.length - 1]).range([0, VIEW_WIDTH]);
  const y = scaleLinear().domain([Math.min(...values), Math.max(...values)]).range([VIEW_HEIGHT, 0]);
  const path = d3line<number>().curve(curveMonotoneX).x((_value, index) => x(index)).y((value) => y(value))([...values]);
  if (!path) return null;
  return (
    <div className={styles.root} data-trend={isUp ? 'up' : 'down'} aria-hidden="true">
      <div className={styles.glow} />
      <svg className={styles.line} viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} preserveAspectRatio="none">
        <path d={path} vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}
