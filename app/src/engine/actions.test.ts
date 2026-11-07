import { describe, expect, it } from 'vitest';
import type { AssetDetail } from './assetDetail';
import { filterByCategory, matchActions, MOST_USED } from './actions';

const asset = (id: string, symbol: string, name: string): AssetDetail => ({ id, symbol, name, price: 1, dayChangePercent: 0, stats: [] });
const assets = { tradable: [asset('aapl', 'AAPL', 'Apple'), asset('aal', 'AAL', 'American Airlines'), asset('eth', 'ETH', 'Ethereum')], held: [asset('eth', 'ETH', 'Ethereum')] };
const labels = (query: string) => matchActions(query, assets).map((action) => action.label);

describe('matchActions', () => {
  it('offers the most used actions before anything is typed', () => {
    expect(matchActions('  ', assets)).toEqual(MOST_USED);
  });
  it('narrows to buying when the query starts with buy', () => {
    expect(labels('buy aa')).toEqual(['Buy AAPL', 'Buy AAL']);
    expect(labels('buy apple')).toEqual(['Buy AAPL']);
  });
  it('sells only what is held', () => {
    expect(labels('sell ')).toEqual(['Sell ETH']);
    expect(labels('sell aapl')).toEqual([]);
  });
  it('sends to people and pays billers by name', () => {
    expect(labels('send ana')).toEqual(['Send to Ana Lim']);
    expect(labels('pay city')).toEqual(['Pay City Power']);
    expect(labels('send daniel')).toEqual(['Send to Daniel Smith', 'Send to Daniel Jones']);
  });
  it('matches names without a verb, actions first', () => {
    expect(labels('priya')).toEqual(['Send to Priya Nair']);
    expect(labels('pay ')[0]).toBe('Pay City Power');
    expect(labels('send ').every((label) => label.startsWith('Send to'))).toBe(true);
    expect(labels('mortgage')).toEqual(['Transfer to Mortgage account']);
  });
  it('takes a verb only once a space follows it, so a lone word still finds the action itself', () => {
    expect(labels('swap')).toEqual(['Swap assets']);
    expect(labels('swap ')).toEqual(['Swap ETH']);
    expect(labels('swap et')).toEqual(['Swap ETH']);
    expect(labels('buy')[0]).toBe('Buy');
  });
  it('filters by category', () => {
    expect(filterByCategory(MOST_USED, 'invest').map((action) => action.id)).toEqual(['buy', 'sell', 'trade']);
  });
});
