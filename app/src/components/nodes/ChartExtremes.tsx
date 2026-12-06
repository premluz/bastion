import { ReferenceDot } from 'recharts';
import styles from './ChartExtremes.module.css';

export interface ExtremePoint {
  x: string;
  y: number;
}

// The line's dot is --accent-signal, which TrendChart re-points at the trend's own colour, so it follows the line.
const END_DOT_RADIUS = 4;
const LABEL_GAP = 8;
// A label on a point this close to either end of the line reads inward from it instead of being cut by the chart's edge
// (2026-12-02, direct feedback: the high at the line's last point showed as "$63,4").
const EDGE_SHARE = 0.15;
type LabelAnchor = 'start' | 'middle' | 'end';

// An end label sits beside its point, level with it, reading inward: above it, the plot's own edge cuts it. Highs only: a
// low at either end sits on the period switcher's row, which covers anything drawn there.
const SIDE_OFFSET = END_DOT_RADIUS + LABEL_GAP;

function ExtremeLabel({ viewBox, text, below, anchor }: { viewBox?: { x?: number; y?: number }; text: string; below: boolean; anchor: LabelAnchor }) {
  const { x = 0, y = 0 } = viewBox ?? {};
  if (anchor !== 'middle') {
    return <text x={anchor === 'end' ? x - SIDE_OFFSET : x + SIDE_OFFSET} y={y} textAnchor={anchor} dominantBaseline="central"
      className={styles.label}>{text}</text>;
  }
  return <text x={x} y={below ? y + LABEL_GAP * 2 : y - LABEL_GAP} textAnchor="middle" className={styles.label}>{text}</text>;
}

function anchorFor(points: readonly ExtremePoint[], point: ExtremePoint): LabelAnchor {
  const share = points.indexOf(point) / Math.max(points.length - 1, 1);
  return share >= 1 - EDGE_SHARE ? 'end' : share <= EDGE_SHARE ? 'start' : 'middle';
}

// Marks the last value with a dot and names the highest and lowest values on the line. Returned as a list (not a
// component) because recharts reads its reference elements as direct children of the chart.
export function renderExtremes(points: readonly ExtremePoint[], format: (value: number) => string) {
  const last = points[points.length - 1];
  if (!last) return [];
  const high = points.reduce((best, point) => (point.y > best.y ? point : best), last);
  const low = points.reduce((best, point) => (point.y < best.y ? point : best), last);
  const common = { yAxisId: 'left', r: 0, ifOverflow: 'visible' } as const;
  return [
    <ReferenceDot key="high" {...common} x={high.x} y={high.y} label={<ExtremeLabel text={format(high.y)} below={false} anchor={anchorFor(points, high)} />} />,
    <ReferenceDot key="low" {...common} x={low.x} y={low.y} label={<ExtremeLabel text={format(low.y)} below anchor="middle" />} />,
    <ReferenceDot key="end" yAxisId="left" ifOverflow="visible" x={last.x} y={last.y} r={END_DOT_RADIUS}
      fill="var(--accent-signal)" stroke="var(--surface-0)" />,
  ];
}
