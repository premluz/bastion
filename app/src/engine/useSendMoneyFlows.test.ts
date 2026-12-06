import { describe, expect, it } from 'vitest';
import { sendKind } from './useSendMoneyFlows';
import { createSendState, type SendState } from './sendMoneyState';

const sent = (recipient: string | null): SendState => ({ ...createSendState({ amountCents: 1000, purpose: 'Coffee' }, 0, 0), stage: 'sent', recipient });

describe('send flow ledger commit', () => {
  it('pays the chosen contact by name and id', () => {
    expect(sendKind.commit?.(sent('daniel-smith'))).toMatchObject({ type: 'pay', to: { name: 'Daniel Smith', contactId: 'daniel-smith' }, amountCents: 1000 });
  });
  it('commits nothing before the transfer has landed', () => {
    expect(sendKind.commit?.({ ...sent('daniel-smith'), stage: 'sending' })).toBeNull();
  });
});
