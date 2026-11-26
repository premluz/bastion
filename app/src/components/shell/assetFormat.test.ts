import { describe, expect, it } from 'vitest';
import explore from '../../../scenes/explore.scene.json';
import { parseMoney } from '../../engine/assetDetail';
import { formatUsd } from './assetFormat';

const SUB_DOLLAR_PRICE = /^\$0\.\d+$/;

function authoredPrices(node: unknown, found: string[] = []): string[] {
  if (typeof node === 'string' && SUB_DOLLAR_PRICE.test(node)) found.push(node);
  else if (node !== null && typeof node === 'object') Object.values(node).forEach((child) => authoredPrices(child, found));
  return found;
}

describe('formatUsd', () => {
  it('reproduces every authored sub-dollar price in the Explore scene', () => {
    const prices = authoredPrices(explore);
    expect(prices.length).toBeGreaterThan(0);
    for (const price of prices) expect(formatUsd(parseMoney(price) ?? Number.NaN)).toBe(price);
  });
});
