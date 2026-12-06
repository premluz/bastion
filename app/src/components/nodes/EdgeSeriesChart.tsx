import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { scaleLinear } from 'd3-scale';
import type { SeriesDataSet } from '../../contracts/data';
import { TabularTick } from './chartCraft';
import { TokenTooltip } from './TokenTooltip';
import { getChartRevealAnimation } from './chartReveal';
import { EdgeDateTick } from './EdgeDateTick';
import styles from './EdgeSeriesChart.module.css';
import gridStyles from './chartGrid.module.css';

type Series = SeriesDataSet['series'][number];

const Y_TICK_COUNT = 4;
/** The value axis takes no room of its own: its labels are drawn over the plot. */
const Y_AXIS_WIDTH = 1;
/** "10000" → "10,000", as the figures above the chart group theirs. Given to the axis: recharts hands its own formatter to the tick. */
const groupThousands = (value: string) => { const amount = Number(value); return Number.isFinite(amount) ? amount.toLocaleString('en-US') : value; };
/** The days labelled: the first, the middle and the last. */
const X_TICK_POSITIONS = [0, 1 / 2, 1];

/** The answer's own geometry, in px: how far the chart reaches past the text guide, and the room kept around labels. */
function useGeometry() {
  const ref = useRef<HTMLDivElement>(null);
  const [geometry, setGeometry] = useState({ inset: 0, room: 0 });
  useLayoutEffect(() => {
    if (!ref.current) return;
    const style = getComputedStyle(ref.current);
    setGeometry({ inset: -Number.parseFloat(style.marginLeft), room: Number.parseFloat(style.rowGap) });
  }, []);
  return { ref, ...geometry };
}

// A chart from screen edge to screen edge (2026-12-01, direct feedback on the portfolio answer): its values start on the
// text guide and sit just above their lines, only the lines between the top and bottom values are drawn, and both the top
// value and the dates have room.
export function EdgeSeriesChart({ series, height }: { series: Series; height: number }) {
  const gradientId = useId();
  const reveal = useMemo(() => getChartRevealAnimation(), []);
  const { ref, inset, room } = useGeometry();
  const rows = series.points.map((point) => ({ x: point.x, y: point.y }));
  const ys = rows.map((row) => row.y);
  const ticks = scaleLinear().domain([Math.min(...ys), Math.max(...ys)]).nice(Y_TICK_COUNT).ticks(Y_TICK_COUNT);
  const xTicks = X_TICK_POSITIONS.map((at) => rows[Math.round(at * (rows.length - 1))]?.x).filter((x): x is string => x !== undefined);
  return (
    <div ref={ref} className={`${styles.edge} ${gridStyles.subtleGrid}`}>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={rows} margin={{ top: room, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-signal)" style={{ stopOpacity: 'var(--tint-subtle)' }} />
              <stop offset="100%" stopColor="var(--accent-signal)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--edge)" vertical={false} horizontalValues={ticks.slice(1, -1)} />
          <XAxis dataKey="x" ticks={xTicks} interval={0} axisLine={false} tickLine={false} height={room * 2}
            tick={<EdgeDateTick count={xTicks.length} inset={inset} room={room} />} />
          <YAxis domain={[ticks[0] ?? 'auto', ticks.at(-1) ?? 'auto']} ticks={ticks} width={Y_AXIS_WIDTH} axisLine={false} tickLine={false}
            // No tick mark and no margin: recharts otherwise starts each label 8px short of the axis, off the text guide.
            tickSize={0} tickMargin={0} tickFormatter={groupThousands}
            tick={<TabularTick textAnchor="start" dx={inset - Y_AXIS_WIDTH} dy={-room / 2} fill="var(--ink-secondary)" />} />
          <Tooltip content={TokenTooltip} cursor={{ stroke: 'var(--edge)' }} />
          <Area type="monotone" dataKey="y" name={series.label} stroke="var(--accent-signal)" strokeWidth={2} strokeLinecap="round"
            fill={`url(#${gradientId})`} dot={false} animationDuration={reveal.animationDuration} animationEasing={reveal.animationEasing} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
