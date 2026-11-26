import type { PortfolioSeriesPoint } from './assetsHome';

// DISPLAY-ONLY price history for an asset's page (2026-11-06), never a data source — the same posture as
// backfillForDisplay: no asset has a year of real prices in the universe, so the line is drawn, seeded by the asset, and
// pinned to what is real: it ends exactly on the current price, and its last day moves by exactly the real 24h change.
// Smooth by construction (a few slow waves, not per-point noise), so the monotone curve reads as a calm line.

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const HISTORY_DAYS = 365;
// Hourly points over a week, TrendChart's own 24H convention (its HAS_INTRADAY_PERIOD note): hourly resolution, a
// window wide enough to label by day. The last day runs from yesterday's close to the price.
const INTRADAY_HOURS = 7 * 24;
const LAST_DAY_HOURS = 24;
// How far a year's start sits from today's price, and how deep the waves run, as fractions of the price.
const YEAR_DRIFT = 0.5;
const YEAR_SWING = 0.12;
const DAY_SWING = 0.006;
const WAVES = 4;

/** A smooth path of `count` values from `from` to `to`, its waves zero at both ends. */
function smoothPath(random: () => number, from: number, to: number, count: number, swing: number): number[] {
  const waves = Array.from({ length: WAVES }, (_, index) => ({
    amplitude: (random() - 0.5) * 2 * swing / (index + 1),
    cycles: index + 1 + random(),
    phase: random() * Math.PI * 2,
  }));
  const wave = (t: number) => waves.reduce((sum, { amplitude, cycles, phase }) => sum + amplitude * Math.sin(Math.PI * 2 * cycles * t + phase), 0);
  const startWave = wave(0);
  const endWave = wave(1);
  return Array.from({ length: count }, (_, index) => {
    const t = count === 1 ? 1 : index / (count - 1);
    const base = from + (to - from) * t;
    const offset = wave(t) - (startWave + (endWave - startWave) * t);
    return Math.max(base * (1 + offset), base * 0.05);
  });
}

export interface AssetDisplaySeries {
  /** One point a day for a year, ending now on `price`. */
  daily: PortfolioSeriesPoint[];
  /** One point an hour for the last week; its last day runs from yesterday's close to `price`. */
  intraday: PortfolioSeriesPoint[];
}

export function assetDisplaySeries(seed: string, price: number, dayChangePercent: number, now: number): AssetDisplaySeries {
  const random = seededRandom(seed);
  const previousClose = price / (1 + dayChangePercent / 100);
  const yearStart = previousClose * (1 + (random() - 0.5) * 2 * YEAR_DRIFT);
  const history = smoothPath(random, yearStart, previousClose, HISTORY_DAYS - 1, YEAR_SWING);
  const daily = [...history, price].map((value, index) => ({ t: new Date(now - (HISTORY_DAYS - 1 - index) * DAY_MS).toISOString(), price: value }));
  const weekStart = daily[daily.length - 1 - INTRADAY_HOURS / LAST_DAY_HOURS]?.price ?? previousClose;
  const earlier = smoothPath(random, weekStart, previousClose, INTRADAY_HOURS - LAST_DAY_HOURS + 1, DAY_SWING * 2);
  const lastDay = smoothPath(random, previousClose, price, LAST_DAY_HOURS + 1, DAY_SWING);
  const hours = [...earlier.slice(0, -1), ...lastDay];
  const intraday = hours.map((value, index) => ({ t: new Date(now - (INTRADAY_HOURS - index) * HOUR_MS).toISOString(), price: value }));
  return { daily, intraday };
}

// Deterministic per-series PRNG (mulberry32) — same technique
// AssetTrendGlyph.tsx's own seededRandom already uses for its generated
// walk, reused here rather than re-derived.
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i += 1) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

// DISPLAY-ONLY history (2026-10-12, direct feedback: the portfolio axis should
// run in months, from a few months back to the current one): the real series
// only spans a week, so this prepends `weeks` weekly points of seeded random-walk
// history ending exactly on the first real point's price. Like densifyForDisplay
// it is never a data source — the headline and delta still come from the real
// series (resolveInvestmentsPeriodDelta never sees it).
export function backfillForDisplay(series: PortfolioSeriesPoint[], seed: string, weeks = 26): PortfolioSeriesPoint[] {
  const first = series[0];
  if (!first || weeks < 1) return series;
  const random = seededRandom(seed);
  const firstTime = new Date(first.t).getTime();
  const weekMs = 7 * 86_400_000;
  const history: PortfolioSeriesPoint[] = [];
  let price = first.price;
  for (let week = 1; week <= weeks; week += 1) {
    // Walking backwards: each earlier week drifts a little around the later one.
    price = Math.max(price * (1 + (random() - 0.5) * 0.12), first.price * 0.2);
    history.unshift({ t: new Date(firstTime - week * weekMs).toISOString(), price });
  }
  return [...history, ...series];
}

// DISPLAY-ONLY texture, never a data source (2026-09-16, direct feedback
// against a reference chart: "need more mocked points to be more like
// this chart not so smooth" — the reference is AssetTrendGlyph's own
// procedurally-generated glyph, explicitly sanctioned in ITS OWN comment
// for a context with "no real data to hold"). The Investments chart is
// not that context — its headline/delta stay computed from the real
// 7-point series untouched (resolveInvestmentsPeriodDelta above never
// calls this) — so this function inserts noisy interpolated steps
// BETWEEN each real consecutive point while landing exactly ON every
// real point's own real price at its own real date. The line's overall
// shape (start, end, every real day's real value) stays truthful; only
// the path connecting them gains texture, the same way a real price
// chart has intra-day movement a daily close-only series can't show.
// stepsBetween defaults to enough points that a 7-point week reads as
// dozens of points, matching the reference's own ~48-point density.
export function densifyForDisplay(series: PortfolioSeriesPoint[], seed: string, stepsBetween = 6): PortfolioSeriesPoint[] {
  if (series.length < 2) return series;
  const random = seededRandom(seed);
  const result: PortfolioSeriesPoint[] = [];
  for (let i = 0; i < series.length - 1; i += 1) {
    const from = series[i]!;
    const to = series[i + 1]!;
    result.push(from);
    const span = to.price - from.price;
    // Noise scaled to this segment's own real move, never a fixed absolute wiggle.
    const noiseScale = Math.max(Math.abs(span), Math.abs(from.price) * 0.01) * 0.35;
    const fromTime = new Date(from.t).getTime();
    const toTime = new Date(to.t).getTime();
    // A spline through the real points (2026-11-08, direct feedback with a reference: softer changes, not sharp): each
    // segment leaves along its neighbours' slope (Catmull-Rom), so a turn rounds off instead of breaking at the real point,
    // as a straight line plus per-segment ripples did (2026-11-06). One faint swell per segment keeps it from looking drawn.
    const slopeFrom = (to.price - (series[i - 1] ?? from).price) / 2;
    const slopeTo = ((series[i + 2] ?? to).price - from.price) / 2;
    const swell = (random() - 0.5) * noiseScale * 0.5;
    for (let step = 1; step <= stepsBetween; step += 1) {
      const t = step / (stepsBetween + 1);
      const hermite = (2 * t ** 3 - 3 * t ** 2 + 1) * from.price + (t ** 3 - 2 * t ** 2 + t) * slopeFrom
        + (-2 * t ** 3 + 3 * t ** 2) * to.price + (t ** 3 - t ** 2) * slopeTo;
      const interpolated = hermite + swell * Math.sin(Math.PI * t);
      // A real, valid interpolated TIMESTAMP (not a suffixed string) —
      // TrendChart's own axis logic (formatAxisLabel, granularityForPeriod,
      // unitLabel) all parse `t` as a real date; an invalid one would
      // corrupt tick labels for these synthetic points specifically. Only
      // the PRICE at this timestamp is synthetic texture; the x-position
      // it's plotted at is real time between two real, honest readings.
      result.push({ t: new Date(fromTime + (toTime - fromTime) * t).toISOString(), price: interpolated });
    }
  }
  result.push(series[series.length - 1]!);
  return result;
}
