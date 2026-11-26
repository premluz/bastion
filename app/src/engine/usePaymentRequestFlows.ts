import { useMemo } from 'react';
import { PAYMENT_REQUEST_DEMO, applyPaymentRequestAction, createPaymentRequestState, isPaymentRequestWaiting, tickPaymentRequest,
  type PaymentRequest, type PaymentRequestAction, type PaymentRequestState } from './paymentRequestState';
import { paymentRequestStepDurations } from './paymentRequestScenes';
import { useFlowRunner, type ScenarioKind } from './useFlowRunner';

// The company behind the request, as universe/contacts.json lists it.
const LUMEN_CONTACT_ID = 'lumen-studio';

const paymentRequestKind: ScenarioKind<PaymentRequest, PaymentRequestState, PaymentRequestAction> = {
  create: (_request, now) => createPaymentRequestState(now, paymentRequestStepDurations[0] ?? 0),
  apply: applyPaymentRequestAction,
  tick: (state, now) => tickPaymentRequest(state, now, paymentRequestStepDurations),
  deadline: (state) => isPaymentRequestWaiting(state) ? state.dueAt : null,
  commit: (state) => state.stage === 'sent' ? { type: 'pay', to: { name: PAYMENT_REQUEST_DEMO.company, contactId: LUMEN_CONTACT_ID },
    amountCents: PAYMENT_REQUEST_DEMO.amountCents, from: 'money', note: `Invoice ${PAYMENT_REQUEST_DEMO.invoice}` } : null,
};

type PaymentRequestMessage = { id: number; paymentRequest?: PaymentRequest };
export function usePaymentRequestFlows(messages: PaymentRequestMessage[]) {
  const requests = useMemo(() => messages.map(({ id, paymentRequest }) => ({ id, request: paymentRequest })), [messages]);
  return useFlowRunner(requests, paymentRequestKind);
}
