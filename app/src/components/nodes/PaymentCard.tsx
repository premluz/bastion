import { useRef } from 'react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ChevronRightIcon, CurrencyDollarIcon, HomeIcon, WalletIcon } from '@heroicons/react/24/outline';
import { RollingText } from '../trail/RollingText';
import { StreamingText } from '../trail/StreamingText';
import { PaymentTransferDetails } from './PaymentTransferDetails';
import { FlowLight } from './FlowLight';
import { TransferEnergy } from './TransferEnergy';
import type { PaymentCardProps, PaymentParty } from '../../contracts/props/payment-card';
import '../../theme/approval.css';
import heroBalanceStyles from '../../theme/heroBalance.module.css';
import '../../theme/sending.css';
import '../../theme/slide-submit.css';
import styles from './PaymentCard.module.css';


// Fills the 64px route disc (--send-avatar-size) so no band of the disc
// shows around it as a darker ring (2026-10-06, direct feedback).
const AVATAR_SIZE = 64;
const ACCOUNT_ICON = { wallet: WalletIcon, house: HomeIcon, coin: CurrencyDollarIcon } as const;

// Where the money comes from when the scenario does not say (2026-11-07, direct feedback): the user's current account.
const CURRENT_ACCOUNT: PaymentParty = { name: 'Current account', icon: 'wallet' };

// A person is their initials, never their photo (2026-11-07, direct feedback); one of the user's own accounts is its icon
// (2026-10-31, direct feedback: Prem's photo and "MA" read as money going to someone else, when both ends are Prem's).
function PartyDisc({ party }: { party: PaymentParty }) {
  if (!party.icon) return <Avatar name={party.name} size={AVATAR_SIZE} />;
  const Icon = ACCOUNT_ICON[party.icon];
  return <Icon className={styles.accountIcon} />;
}

// data-pane-part marks what a full-screen stage and the card in the thread both show, so it can travel between the two
// (shell PaneStage; attributes only, CLAUDE.md rule 7).
function TransferRoute({ from, to, isSuccess, isPending, inline, landing }: {
  from: PaymentParty; to: PaymentParty; isSuccess: boolean; isPending: boolean; inline: boolean; landing: PaymentCardProps['landing'];
}) {
  const hasCheck = isSuccess && landing !== 'destination';
  // A receipt brought by the ring lands part by part as the rim crosses it (shell RingSweep, data-ring-crossed).
  const wake = landing === 'receipt' ? '' : undefined;
  return <div className={styles.route} data-success={isSuccess ? '' : undefined} data-landing={landing}
    data-pending={isPending ? '' : undefined} data-inline={inline ? '' : undefined} aria-hidden="true">
    <span className={styles.party} data-side="from" data-pane-part="party-from" data-ring-wake={wake}><span className={styles.disc} data-flow-stroke="ring"><PartyDisc party={from} /></span></span>
    <span className={styles.lane} data-pane-part="lane" data-ring-wake={wake}>
      <span className={styles.chevrons}>
        <ChevronRightIcon className={styles.chevron} data-flow-stroke="chevron" />
        <ChevronRightIcon className={styles.chevron} data-flow-stroke="chevron" />
        <ChevronRightIcon className={styles.chevron} data-flow-stroke="chevron" />
      </span>
      {/* Landing at the destination, the light runs inside the strokes instead (FlowLight). */}
      {landing === 'check' && <TransferEnergy isPending={isPending} isSuccess={hasCheck} />}
      {hasCheck && <span className={styles.mark} data-pane-part="check" data-pane-fit="box">
        <svg viewBox="0 0 24 24" className={styles.check}><path d="M6.5 12.5l3.5 3.5 7.5-8" pathLength={1} /></svg>
      </span>}
    </span>
    <span className={styles.party} data-side="to" data-pane-part="party-to" data-ring-wake={wake}><span className={styles.disc} data-flow-stroke="ring"><PartyDisc party={to} /></span></span>
    {isPending && landing === 'destination' && <FlowLight />}
  </div>;
}

// The action's name leads the card, a section's heading rather than a page's (2026-11-08, direct feedback), and becomes the send's progress (2026-11-08, direct feedback:
// title, amount, the two ends, the details — the confirmation page's order).
// The title and the result stream in on the composer's soft edge, tinted (2026-11-09, direct request: the rough mask it had
// was not the same stream); "Sending…" keeps its shimmer, which a streamed edge would hide.
function InlineStateLabel({ label, pending }: { label: string; pending: boolean }) {
  return <div className={styles.inlineLabel} role="status">
    {pending
      ? <Heading key={label} level={3} className={styles.inlineLabelText} data-pending="" data-pane-part="title">{label}</Heading>
      : <Heading key={label} level={3} className={styles.inlineLabelStream} data-pane-part="title"><StreamingText text={label} tinted /></Heading>}
  </div>;
}

function Amount({ amount, page }: { amount: string; page: boolean }) {
  return <Text type="display-1" className={`${heroBalanceStyles.heroAmount}${page ? ` ${styles.pageAmount}` : ''}`} hasTabularNumbers display="block" data-pane-part="amount">${amount}</Text>;
}

// Each end's name, always (2026-11-07, direct feedback), and what the transfer does to it, centred under its disc. Once
// the transfer lands the two ends have stepped back for the check, so their names give way to one line under it, "Sent to …"
// (2026-12-03, direct feedback; supersedes the 2026-10-31 captions rolling to their outcome and staying).
function PartyCaptions({ from, to, isLanded }: { from: PaymentParty; to: PaymentParty; isLanded: boolean }) {
  if (isLanded) return <div className={styles.sentTo} data-pane-part="sent-to">
    <Text type="supporting" weight="medium">Sent to {to.name}</Text>
  </div>;
  return <div className={styles.ends}>
    {([['from', from], ['to', to]] as const).map(([side, party]) => <div key={side} className={styles.end} data-side={side} data-pane-part={`end-${side}`}>
      <Text type="supporting" weight="medium">{party.name}</Text>
      {party.caption && <Text type="supporting" color="secondary" hasTabularNumbers>
        <RollingText text={party.caption} />
      </Text>}
    </div>)}
  </div>;
}

function PaymentActions({ mode, error }: Pick<PaymentCardProps, 'mode' | 'error'>) {
  const editing = mode === 'editing';
  const terminal = mode === 'confirming' || mode === 'sending' || mode === 'sent' || mode === 'cancelled';
  const primary = <span data-payment-action={editing ? 'save' : 'accept'}><Button label={editing ? 'Review changes' : 'Confirm'}
    variant="primary" className={styles.chip} isDisabled={Boolean(error)} /></span>;
  const cancel = <span data-payment-action="cancel"><Button label="Not now" variant="ghost" className={styles.chip} /></span>;
  // Not now · Confirm, pushed right so the primary sits under the thumb (2026-10-07 voice, extended to chat 2026-10-09);
  // no Edit (2026-10-31, direct feedback: three equal buttons were too many). DOM order matches visual.
  return <div className={styles.actionsViewport} data-hidden={terminal ? '' : undefined} inert={terminal} aria-hidden={terminal}>
    <div className={styles.actions}>
      {cancel}{primary}
    </div>
  </div>;
}

export function PaymentCard(props: PaymentCardProps) {
  const root = useRef<HTMLDivElement>(null);
  const inline = props.presentation === 'inline';
  const page = props.presentation === 'page';
  // A page plays the inline card's send: the discs meet in the check.
  const playsInline = inline || page;
  const editing = props.mode === 'editing';
  const success = props.mode === 'sent';
  // The ends give way to "Sent to …" only where a check takes the lane.
  const landed = success && props.landing !== 'destination';
  const pending = props.mode === 'sending';
  const inlineLabel = pending ? 'Sending…' : success ? 'Transfer complete' : props.title;
  const from = props.from ?? CURRENT_ACCOUNT;
  const detailRows = [{ label: 'From', value: from.name }, { label: 'To', value: props.to.name }, ...props.details,
    ...(props.purpose ? [{ label: 'Note', value: props.purpose }] : [])];
  return <div ref={root} className={styles.root} data-payment-card={props.mode} data-presentation={props.presentation} data-landing={props.landing}>
    <Card variant="default" padding={0} className={styles.card ?? ''}>
      {!playsInline && <header className={styles.header}><Text type="body" weight="medium">{props.title}</Text></header>}
      {editing ? <div className={styles.fields}>
        <div data-payment-field="amount"><TextInput label="Amount in USD" value={props.amount}
          onChange={(value) => root.current?.setAttribute('data-payment-amount', value)} /></div>
        <div data-payment-field="purpose"><TextInput label="Payment note" value={props.purpose}
          onChange={(value) => root.current?.setAttribute('data-payment-purpose', value)} /></div>
      </div> : inline ? <>
        <InlineStateLabel label={inlineLabel} pending={pending} />
        <div className={styles.inlineAmount}><Amount amount={props.amount} page={false} /></div>
        <TransferRoute from={from} to={props.to} isSuccess={success} isPending={pending} inline landing={props.landing} />
        <PartyCaptions from={from} to={props.to} isLanded={landed} />
        <div className={styles.summary}><PaymentTransferDetails rows={detailRows} /></div>
      </> : <>
        <TransferRoute from={from} to={props.to} isSuccess={success} isPending={playsInline && pending} inline={playsInline} landing={props.landing} />
        <PartyCaptions from={from} to={props.to} isLanded={landed} />
        {/* A page's title and its send's progress are its header's (ActionConfirmStep). */}
        <div className={styles.summary}>
          <Amount amount={props.amount} page={page} />
          <PaymentTransferDetails rows={detailRows} />
        </div>
      </>}
      {editing && <Text type="supporting" color="secondary">Main balance: {props.balance}</Text>}
      {props.error && <Text role="alert">{props.error}</Text>}
      {!page && <PaymentActions mode={props.mode} error={props.error} />}
    </Card>
    {props.note && <Text type="supporting" color="secondary">{props.note}</Text>}
  </div>;
}
