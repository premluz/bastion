import { describe, expect, it } from 'vitest';
import { PaymentCardPropsSchema } from '../contracts/props/payment-card';
import { buildTopUpScene, topUpCommand } from './mortgageTopUpScenes';
import { applyTopUpAction, createTopUpState, ethPrice, type TopUpSource } from './mortgageTopUpState';

function confirmation(source: TopUpSource) {
  const review = applyTopUpAction(createTopUpState(0, 0, true), { type: 'source', value: source, advance: true }, 0);
  const node = buildTopUpScene(review, 'inline', true).layout.children?.find((child) => child.id === 'top-up-payment');
  return PaymentCardPropsSchema.parse(node?.props);
}

describe('mortgage cover confirmation', () => {
  it('from Saving, a move into Spending that arrives at once for free', () => {
    const props = confirmation('saving');
    expect(props.from).toEqual({ name: 'Saving', icon: 'coin' });
    expect(props.to).toEqual({ name: 'Spending', icon: 'wallet' });
    expect(props.amount).toBe('216.00');
    expect(props.details).toEqual([{ label: 'Arrives', value: 'Instantly' }, { label: 'Network fee', value: 'No fee' }]);
    expect(topUpCommand('saving', 21600, 'note')).toEqual({ type: 'transfer', from: 'usdt', to: 'current', amountCents: 21600, note: 'note' });
  });
  it('from ETH, a market sale into Spending, its details the sale\'s', () => {
    const props = confirmation('eth');
    expect(props.from).toEqual({ name: 'ETH', icon: 'coin' });
    expect(props.details.map((detail) => detail.label)).toEqual(['Order', 'Price', 'You sell', 'Fee']);
    const command = topUpCommand('eth', 21600, 'note');
    expect(command).toMatchObject({ type: 'sell', to: 'current', asset: { assetId: 'eth', price: ethPrice() } });
    expect(command.type === 'sell' && command.asset.quantity * command.asset.price).toBeCloseTo(216);
  });
});
