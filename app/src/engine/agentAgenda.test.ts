import { describe, expect, it } from 'vitest';
import { AGENDA, agendaItemForScene, handoverLine, nextAgendaItem, parseOfferAnswer } from './agentAgenda';
import { parsePaymentRequest } from './paymentRequestState';
import { parseTopUpRequest } from './mortgageTopUpState';

describe('agent agenda', () => {
  it('only lists actions that run a scenario, in list order, and each prompt starts its scenario', () => {
    expect(AGENDA.map((item) => item.id)).toEqual(['mortgage', 'opportunities', 'payment-request']);
    expect(parseTopUpRequest(AGENDA[0]!.prompt)).not.toBeNull();
    expect(parsePaymentRequest(AGENDA[2]!.prompt)).not.toBeNull();
    expect(agendaItemForScene('market-opportunities')?.id).toBe('opportunities');
    expect(agendaItemForScene('hottest-crypto-week')).toBeUndefined();
  });

  it('offers the first action not yet handled', () => {
    expect(nextAgendaItem(new Set())?.id).toBe('mortgage');
    expect(nextAgendaItem(new Set(['mortgage']))?.id).toBe('opportunities');
    expect(nextAgendaItem(new Set(['mortgage', 'opportunities']))?.id).toBe('payment-request');
    expect(nextAgendaItem(new Set(['mortgage', 'opportunities', 'payment-request']))).toBeNull();
  });

  it('phrases handovers as a list', () => {
    expect(handoverLine(AGENDA[0]!, false)).toBe('Next, your mortgage account is $190 short for today’s repayment. Shall we top it up?');
    expect(handoverLine(AGENDA[2]!, true)).toBe('First, Priya Nair at Lumen Studio sent you a $240 invoice. Shall we review it?');
  });

  it('reads yes and no answers, and refuses mixed ones', () => {
    expect(parseOfferAnswer('yes please')).toBe('yes');
    expect(parseOfferAnswer('sure, go ahead')).toBe('yes');
    expect(parseOfferAnswer('not now, skip it')).toBe('no');
    expect(parseOfferAnswer('yes no')).toBeNull();
    expect(parseOfferAnswer('what time is it')).toBeNull();
  });
});
