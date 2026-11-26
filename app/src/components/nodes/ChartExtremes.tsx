import { ReferenceDot } from 'recharts';
import styles from './ChartExtremes.module.css';

export interface ExtremePoint {
  x: string;
  y: number;
}

// The line's dot is --accent-signal, which TrendChart re-points at the trend's own colour, so it follows the line.
const END_DOT_RADIUS = 4;
const LABEL_GAP = 8;

function ExtremeLabel({ viewBox, text, below }: { viewBox?: { x?: number; y?: number }; text: string; below: boolean }) {
  const { x = 0, y = 0 } = viewBox ?? {};
  return <text x={x} y={below ? y + LABEL_GAP * 2 : y - LABEL_GAP} textAnchor="middle" className={styles.label}>{text}</text>;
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
    <ReferenceDot key="high" {...common} x={high.x} y={high.y} label={<ExtremeLabel text={format(high.y)} below={false} />} />,
    <ReferenceDot key="low" {...common} x={low.x} y={low.y} label={<ExtremeLabel text={format(low.y)} below />} />,
    <ReferenceDot key="end" yAxisId="left" ifOverflow="visible" x={last.x} y={last.y} r={END_DOT_RADIUS}
      fill="var(--accent-signal)" stroke="var(--surface-0)" />,
  ];
}
