import { seededRandom, type PortfolioSeriesPoint } from './assetsHome';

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
