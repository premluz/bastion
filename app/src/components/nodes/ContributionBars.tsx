import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Text } from '@astryxdesign/core/Text';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import type { ContributionBarsProps } from '../../contracts/props/contribution-bars';
import { TabularTick } from './chartCraft';
import { TokenTooltip } from './TokenTooltip';
import { getChartRevealAnimation } from './chartReveal';
import gridStyles from './chartGrid.module.css';
import styles from './ContributionBars.module.css';

// Slightly rounded bars, and the label column only as wide as its labels, so the bars fill the answer (2026-12-01, direct
// feedback: a fixed 160px label column left the chart small).
const BAR_RADIUS = 4;
/** TabularTick's own label size, and the room its dx and recharts' tick mark take beside the label. */
const TICK_FONT_PX = 11;
const TICK_ROOM_PX = 16;

// Measured, because recharts' width="auto" cannot see inside a custom tick and collapses the column.
function labelColumnWidth(labels: readonly string[]) {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) throw new Error('contribution-bars: no 2D canvas to measure its labels with.');
  context.font = `${TICK_FONT_PX}px ${getComputedStyle(document.documentElement).getPropertyValue('--face-data')}`;
  return Math.ceil(Math.max(0, ...labels.map((label) => context.measureText(label).width))) + TICK_ROOM_PX;
}

// "What drove this one outcome, ranked by contribution?" (node-vocabulary.md,
// Phase 21 follow-up) — bar-series compares bar HEIGHTS across categories/
// periods on a shared vertical axis (a distribution); this node answers a
// different question, several named factors behind ONE outcome, each its
// own horizontal bar, sorted by size. Custom via recharts (same craft as
// bar-series: token colors, tabular-numeral ticks, tooltip through
// TokenTooltip) — BarChart layout="vertical" is recharts' own name for
// horizontal bars (axes swap: YAxis carries the category labels, XAxis the
// numeric scale).
//
// Row order is authored, never sorted client-side — same "order preserved,
// not computed" discipline concentration-map's own vocabulary entry
// established: a scene author ranks the drivers, this node renders exactly
// that order top-to-bottom (recharts' own category-axis convention already
// reads first-row-at-top for a vertical layout).
export function ContributionBars({ title, valueSuffix, data }: ContributionBarsProps) {
  // Named, scoped rule-15 exception (2026-08-31, direct feedback: "the new
  // contribution chart should also animate") — same reveal chartReveal.ts
  // already documents for TimeSeries.tsx's own bleed chart and
  // AssetTrendGlyph.tsx's sparklines: a chart's own intrinsic draw-in,
  // token-timed, not the renderer's scene-assembly stagger this rule
  // otherwise governs. Read once per mount, not per-render, per the same
  // precedent.
  const reveal = useMemo(() => getChartRevealAnimation(), []);
  const series = data.series[0];
  const labelWidth = useMemo(() => labelColumnWidth(series?.points.map((point) => point.x) ?? []), [series]);
  if (!series || series.points.length === 0) {
    return <EmptyState title="No contribution data" description="No ranked drivers returned for this query." />;
  }

  const rows = series.points.map((point) => ({ x: point.x, y: point.y }));
  const suffix = valueSuffix ?? '%';
  // 44px/row, not bar-series's own denser packing — this axis carries a
  // real text label per row (bar-series's own x-axis is a compact tick),
  // and a tight row height let recharts' own auto-tick-thinning silently
  // drop alternating category labels (confirmed live: "Governance /
  // Buyback" and "Staking growth" vanished at 32px/row, only every other
  // row's label rendered) — the same class of bug TrendChart.tsx's own
  // explicit-ticks fix already documents for a continuous axis, here on
  // a categorical one instead. interval={0} on YAxis (below) is the
  // actual fix; the taller row height keeps the forced labels legible
  // rather than merely present but overlapping.
  const rowHeight = 44;

  return (
    <div className={`${styles.root} ${gridStyles.subtleGrid}`}>
      {title && <Text type="label">{title}</Text>}
      <ResponsiveContainer width="100%" height={rows.length * rowHeight}>
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--edge)" horizontal={false} />
          {/* The formatter sits on the axis: recharts hands the axis's own to a tick element, over any set on the element. */}
          <XAxis type="number" tickFormatter={(value) => `${value}${suffix}`} tick={<TabularTick textAnchor="middle" dx={0} dy={12} />} />
          <YAxis type="category" dataKey="x" width={labelWidth} interval={0} tick={<TabularTick textAnchor="end" dx={-8} dy={4} />} />
          <Tooltip content={TokenTooltip} cursor={{ fill: 'var(--surface-2)' }} />
          <Bar
            dataKey="y"
            name={series.label}
            unit={suffix}
            fill="var(--accent-signal)"
            radius={BAR_RADIUS}
            isAnimationActive
            animationDuration={reveal.animationDuration}
            animationEasing={reveal.animationEasing}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
