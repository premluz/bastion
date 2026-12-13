import type { HydratedScene } from '../../contracts/scene';

/** The confirmation's one node, the payment card as a page, in a mode and with a landing (PaymentCard). */
export function paymentConfirmScene(name: string, card: Record<string, unknown>, mode: string, landing: 'check' | 'destination' | 'receipt'): HydratedScene {
  return { id: 'action-confirmation', title: name, intents: [], thinking: [], data: {},
    layout: { id: 'action-payment', type: 'payment-card', props: { ...card, presentation: 'page', mode, landing } } };
}
