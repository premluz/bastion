import { describe, expect, it } from 'vitest';
import { mergeLingering, type LingeringRow } from './useLingeringRows';

const row = (id: string) => ({ id });
const liveRows = (...ids: string[]): LingeringRow<{ id: string }>[] => ids.map((id) => ({ row: row(id), leaving: false }));
const shape = (rows: readonly LingeringRow<{ id: string }>[]) => rows.map((entry) => `${entry.row.id}${entry.leaving ? '!' : ''}`).join(' ');

describe('mergeLingering', () => {
  it('keeps a dropped row where it stood, marked as leaving', () => {
    expect(shape(mergeLingering(liveRows('a', 'b', 'c'), [row('a'), row('c')]))).toBe('a b! c');
    expect(shape(mergeLingering(liveRows('a', 'b', 'c'), [row('c')]))).toBe('a! b! c');
    expect(shape(mergeLingering(liveRows('a', 'b'), []))).toBe('a! b!');
  });
  it('takes new rows in their own order around the leaving ones', () => {
    expect(shape(mergeLingering(liveRows('a', 'b', 'ask'), [row('x'), row('y'), row('ask')]))).toBe('a! b! x y ask');
  });
  it('holds a row that is still leaving, and brings back one that is asked for again', () => {
    const leaving = mergeLingering(liveRows('a', 'b'), [row('b')]);
    expect(shape(mergeLingering(leaving, [row('b'), row('c')]))).toBe('a! b c');
    expect(shape(mergeLingering(leaving, [row('a'), row('b')]))).toBe('a b');
  });
});
