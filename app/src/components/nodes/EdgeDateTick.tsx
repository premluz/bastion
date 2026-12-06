import { TabularTick } from './chartCraft';

const DATE_LABEL = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** "2026-11-01" → "1 Nov"; anything that is not a date is shown as it is. */
export function shortDate(value: string) {
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isNaN(time) ? value : DATE_LABEL.format(time);
}

// The date band of an edge-to-edge chart: the first label starts on the text guide and the last ends on it, so neither is
// cut by the screen edge; the ones between are centred on their day.
export function EdgeDateTick({ x, y, payload, index, count, inset, room }: {
  x?: number; y?: number; payload?: { value: string | number }; index?: number; count: number; inset: number; room: number;
}) {
  const isFirst = index === 0;
  const isLast = index === count - 1;
  const anchor = isFirst ? 'start' : isLast ? 'end' : 'middle';
  const dx = isFirst ? inset : isLast ? -inset : 0;
  return <TabularTick {...(x !== undefined ? { x } : {})} {...(y !== undefined ? { y } : {})} {...(payload ? { payload } : {})}
    textAnchor={anchor} dx={dx} dy={room} fill="var(--ink-secondary)" tickFormatter={shortDate} />;
}
