import { describe, expect, it } from 'vitest';
import { parseMoney, resolveAssetDetail } from './assetDetail';
import { assetDisplaySeries } from './assetDisplaySeries';

describe('resolveAssetDetail', () => {
  it('reads a held asset as owned, with its position from the wallet', () => {
    const eth = resolveAssetDetail('eth');
    expect(eth?.symbol).toBe('ETH');
    expect(eth?.position?.quantity).toBe(1.2);
    expect(eth?.position?.cost).toBeCloseTo(1.2 * 2100);
    expect(eth?.position?.value).toBeCloseTo(1.2 * (eth?.price ?? 0));
  });

  it('reads an Explore-only asset as not owned, priced from its listing', () => {
    const btc = resolveAssetDetail('btc');
    expect(btc?.name).toBe('Bitcoin');
    expect(btc?.position).toBeUndefined();
    expect(btc?.price).toBe(63480);
    expect(btc?.dayChangePercent).toBe(3.74);
    expect(btc?.stats.map((stat) => stat.label)).toEqual(['Market cap', '24h volume', 'Network']);
  });

  it('knows nothing it cannot price', () => {
    expect(resolveAssetDetail('no-such-asset')).toBeUndefined();
  });
});

describe('assetDisplaySeries', () => {
  const now = Date.parse('2026-11-06T12:00:00Z');

  it('ends on the price, its last day moving by the real change', () => {
    const { daily, intraday } = assetDisplaySeries('btc', 100, 25, now);
    expect(daily.at(-1)?.price).toBe(100);
    expect(daily.at(-2)?.price).toBeCloseTo(80);
    expect(intraday.at(-25)?.price).toBeCloseTo(80);
    expect(intraday.at(-1)?.price).toBeCloseTo(100);
    expect(intraday).toHaveLength(7 * 24 + 1);
    expect(daily).toHaveLength(365);
  });

  it('is the same line every time for the same asset', () => {
    expect(assetDisplaySeries('eth', 10, 1, now)).toEqual(assetDisplaySeries('eth', 10, 1, now));
  });
});

describe('parseMoney', () => {
  it('reads listing prices and rejects blanks', () => {
    expect(parseMoney('$63,480.00')).toBe(63480);
    expect(parseMoney('$0.0068')).toBe(0.0068);
    expect(parseMoney('')).toBeUndefined();
  });
});
