// The streaming edge's engine, ported from the premlab StreamingText (studio-ui/packages/premlab, `streaming-text`;
// pacing from Iconiq's streaming-text, MIT © 2024–2026 Edwin Vakayil), trimmed to the feathered edge Bastion uses.
// The whole string is always laid out, so nothing reflows as it streams.

/** Frame-time guards: the first frame has no previous timestamp; a long stall must not jump the text. */
export const FRAME = { firstMs: 1000 / 60, maxMs: 40 } as const;
/** Catch-up: each unit still waiting adds this much speed (units/s), up to the ceiling. */
export const CATCH_UP = { perPendingUnit: 3.5, maxRate: 220 } as const;

let segmenter: Intl.Segmenter | null | undefined;

/** User-perceived characters, so an emoji sequence or an accented letter is never split mid-animation. */
function graphemes(text: string): string[] {
  // Engines without Intl.Segmenter fall back to code points: correct for almost all text.
  if (segmenter === undefined) segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  return segmenter === null ? Array.from(text) : Array.from(segmenter.segment(text), (part) => part.segment);
}

export type Unit = 'character' | 'word';

// A word keeps its trailing whitespace; leading whitespace is its own token. Joined, the tokens are the exact text.
const WORD_TOKEN = /\S+\s*|\s+/gu;

/** The pieces the edge moves over: graphemes, or whole words. */
export function tokenize(text: string, unit: Unit): string[] {
  return unit === 'word' ? text.match(WORD_TOKEN) ?? [] : graphemes(text);
}

export interface Pace {
  /** Base speed in units per second. */
  rate: number;
  /** Speed up while much text is waiting, so long answers don't drag. */
  catchUp: boolean;
}

export interface Progress {
  /** Position of the leading edge, in units; runs past the text by the edge length so the edge drains too. */
  shown: number;
  /** Fractional units earned but not yet shown, so the pace is independent of the frame rate. */
  credit: number;
}

export function advance(progress: Progress, total: number, elapsedMs: number, pace: Pace): Progress {
  const waiting = total - progress.shown;
  const rate = pace.catchUp ? Math.min(CATCH_UP.maxRate, Math.max(pace.rate, waiting * CATCH_UP.perPendingUnit)) : pace.rate;
  const credit = progress.credit + (elapsedMs * rate) / 1000;
  const step = Math.floor(credit);
  const shown = Math.min(total, progress.shown + step);
  return { shown, credit: shown === total ? 0 : credit - step };
}

export interface Segments {
  settled: string;
  edge: string;
  pending: string;
}

/** Settled text, the moving edge, and the laid-out but invisible rest, from a list of units. */
export function split(units: readonly string[], shown: number, edgeLength: number): Segments {
  const edgeEnd = Math.max(0, Math.min(units.length, shown));
  const edgeStart = Math.max(0, Math.min(edgeEnd, shown - edgeLength));
  return { settled: units.slice(0, edgeStart).join(''), edge: units.slice(edgeStart, edgeEnd).join(''), pending: units.slice(edgeEnd).join('') };
}
