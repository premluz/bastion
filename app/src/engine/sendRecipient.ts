import { PAYEES } from './actions';
import { shortAddress } from './receiveNetworks';

// Who a Send goes to (2026-11-19, direct feedback: the recipient is chosen, not typed into a form field): someone the
// user has paid before, or an address typed or pasted. Simulated like every transfer here (CLAUDE.md §1).
export type SendRecipient =
  | { kind: 'person'; id: string; name: string }
  | { kind: 'address'; address: string };

// The shortest address any listed network uses (a legacy Bitcoin address); anything shorter is still a name being typed.
const MIN_ADDRESS_LENGTH = 26;
const ADDRESS_CHARACTERS = /^[A-Za-z0-9]+$/;

/** Whether the text reads as a whole address rather than a name: one unbroken alphanumeric run of address length. */
export function isAddress(text: string): boolean {
  const candidate = text.trim();
  return candidate.length >= MIN_ADDRESS_LENGTH && ADDRESS_CHARACTERS.test(candidate);
}

const people = (): SendRecipient[] => PAYEES.filter((payee) => payee.kind === 'person')
  .map((payee) => ({ kind: 'person', id: payee.id, name: payee.name }));

/** The people to offer: everyone before anything is typed, then those whose name has a word starting with each typed
 *  word ("dan s" finds Daniel Smith). */
export function matchRecipients(query: string): SendRecipient[] {
  const needles = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return people().filter((person) => {
    if (person.kind !== 'person') return false;
    const words = person.name.toLowerCase().split(/\s+/);
    return needles.every((needle) => words.some((word) => word.startsWith(needle)));
  });
}

/** How a recipient is named on a chip or a confirmation: the person, or the address's two ends. */
export function recipientName(recipient: SendRecipient): string {
  return recipient.kind === 'person' ? recipient.name : shortAddress(recipient.address);
}
