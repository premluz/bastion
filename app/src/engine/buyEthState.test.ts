import { describe, expect, it } from 'vitest';
import { applyBuyEthAction, buyEthDeadline, createBuyEthState, tickBuyEth, type BuyEthState } from './buyEthState';

const runClock = (state: BuyEthState): BuyEthState => {
  const due = buyEthDeadline(state);
  return due === null ? state : runClock(tickBuyEth(state, due));
};

describe('buy ETH flow', () => {
  it('walks from the greeting to a confirmed quote', () => {
    let state = runClock(applyBuyEthAction(createBuyEthState(200), { type: 'advance' }, 0));
    expect(state).toMatchObject({ stage: 'choice', choicePresent: true });
    state = applyBuyEthAction(state, { type: 'select', value: 'USDT' }, 0);
    expect(state).toMatchObject({ stage: 'acknowledge', currency: 'USDT' });
    state = runClock(applyBuyEthAction(state, { type: 'advance' }, 0));
    expect(state.stage).toBe('introduction');
    state = applyBuyEthAction(applyBuyEthAction(state, { type: 'advance' }, 0), { type: 'confirm' }, 0);
    expect(state.stage).toBe('confirmed');
  });
  it('waits for its deadline, and on the user where it has none', () => {
    const thinking = applyBuyEthAction(createBuyEthState(200), { type: 'advance' }, 1000);
    expect(tickBuyEth(thinking, thinking.dueAt - 1)).toBe(thinking);
    expect(buyEthDeadline(createBuyEthState(200))).toBeNull();
  });
  it('refuses a balance that cannot cover the amount, and leaves an unchanged state as it is', () => {
    const choice = runClock(applyBuyEthAction(createBuyEthState(900), { type: 'advance' }, 0));
    expect(applyBuyEthAction(choice, { type: 'select', value: 'USDC' }, 0)).toBe(choice);
    expect(applyBuyEthAction(choice, { type: 'confirm' }, 0)).toBe(choice);
    const hidden = applyBuyEthAction(choice, { type: 'hideChoice' }, 0);
    expect(applyBuyEthAction(hidden, { type: 'hideChoice' }, 0)).toBe(hidden);
  });
});
