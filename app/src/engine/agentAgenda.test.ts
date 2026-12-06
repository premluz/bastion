import { describe, expect, it } from 'vitest';
import { AGENDA, MORTGAGE_TOP_UP, agendaItemForScene, handoverLine, nextAgendaItem, parseOfferAnswer } from './agentAgenda';
import { parsePaymentRequest } from './paymentRequestState';
import { parseTopUpRequest } from './mortgageTopUpState';

describe('agent agenda', () => {
  it('only lists actions that run a scenario, in list order, and each prompt starts its scenario', () => {
    expect(AGENDA.map((item) => item.id)).toEqual(['portfolio', 'opportunities', 'payment-request']);
    expect(parsePaymentRequest(AGENDA[2]!.prompt)).not.toBeNull();
    expect(agendaItemForScene('portfolio-last-month')?.id).toBe('portfolio');
    expect(agendaItemForScene('market-opportunities')?.id).toBe('opportunities');
    expect(agendaItemForScene('hottest-crypto-week')).toBeUndefined();
  });

  it('keeps the top-up prompt for the home alert, off the list', () => {
    expect(parseTopUpRequest(MORTGAGE_TOP_UP.prompt)).not.toBeNull();
    const listed: readonly string[] = AGENDA.map((item) => item.id);
    expect(listed).not.toContain(MORTGAGE_TOP_UP.id);
  });

  it('offers the first action not yet handled', () => {
    expect(nextAgendaItem(new Set())?.id).toBe('portfolio');
    expect(nextAgendaItem(new Set(['portfolio']))?.id).toBe('opportunities');
    expect(nextAgendaItem(new Set(['portfolio', 'opportunities']))?.id).toBe('payment-request');
    expect(nextAgendaItem(new Set(['portfolio', 'opportunities', 'payment-request']))).toBeNull();
  });

  it('phrases handovers as a list', () => {
    expect(handoverLine(AGENDA[1]!, false)).toBe('Next, three assets broke out this week, and you hold none of them yet. Want to see them?');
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
