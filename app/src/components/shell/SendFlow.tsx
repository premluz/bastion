import { useState } from 'react';
import { amountText, groupAmount } from '../../engine/amountInput';
import type { AssetDetail } from '../../engine/assetDetail';
import { resolveAssetDetail } from '../../engine/assetDetail';
import type { LedgerCommand } from '../../engine/ledger/commands';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { recipientName, type SendRecipient } from '../../engine/sendRecipient';
import { heldAssets } from '../../engine/walletAssets';
import { AssetPicker } from './AssetPicker';
import { formatQuantity } from './assetFormat';
import { FlowStep } from './FlowLayer';
import { PaymentConfirmStep, type PaymentConfirmation } from './PaymentConfirmStep';
import { SendAmountStep } from './SendAmountStep';
import { SendRecipientStep } from './SendRecipientStep';

const USD_DECIMALS = 2;

function confirmationOf(asset: AssetDetail, recipient: SendRecipient, quantity: number): PaymentConfirmation {
  return {
    title: `Send to ${recipientName(recipient)}`, from: { name: asset.symbol, icon: 'coin' }, to: { name: recipientName(recipient) },
    amount: groupAmount(amountText(quantity * asset.price, USD_DECIMALS)),
    details: [{ label: 'Amount', value: formatQuantity(quantity, asset.symbol) },
      ...(asset.network ? [{ label: 'Network', value: asset.network }] : [])],
    balance: formatQuantity(asset.position?.quantity ?? 0, asset.symbol),
  };
}

// Send (2026-11-06, after the references'; reordered 2026-11-19, direct feedback: one question a screen, no form field
// beside the number pad): what to send (skipped when the journey opens on an asset), who to, how much, then the same
// confirmation the other journeys end on. Confirm takes it out of the simulated wallet (CLAUDE.md §1).
function commandOf(asset: AssetDetail, recipient: SendRecipient, quantity: number): LedgerCommand {
  const to = recipient.kind === 'person' ? { name: recipient.name, contactId: recipient.id } : { name: recipientName(recipient) };
  return { type: 'send-asset', asset: { assetId: asset.id, symbol: asset.symbol, quantity, price: asset.price }, to };
}

export function SendFlow({ assetId, onClose }: { assetId?: string | undefined; onClose: () => void }) {
  // Follows the ledger: the engine reads it non-reactively, so a Confirm re-renders this only through the subscription.
  useLedgerStore((state) => state.ledger);
  const [asset, setAsset] = useState<AssetDetail | undefined>(() => (assetId ? resolveAssetDetail(assetId) : undefined));
  const [recipient, setRecipient] = useState<SendRecipient>();
  const [quantity, setQuantity] = useState<number>();
  const [isReviewing, setIsReviewing] = useState(false);
  if (!asset?.position) {
    return <FlowStep header={{ title: 'Send', leading: 'close', onLeadingClick: onClose }}>
      <AssetPicker assets={heldAssets()} mode="held" onPick={setAsset} />
    </FlowStep>;
  }
  // Opened on an asset there is no picker behind the recipient step, so its back leaves the journey.
  if (!recipient) return <SendRecipientStep asset={asset} onPick={setRecipient} onBack={assetId ? onClose : () => setAsset(undefined)} />;
  if (isReviewing && quantity !== undefined) {
    return <PaymentConfirmStep name={`Send ${asset.symbol}`} confirmation={confirmationOf(asset, recipient, quantity)}
      command={commandOf(asset, recipient, quantity)}
      onBack={() => setIsReviewing(false)} onDone={onClose} />;
  }
  return <SendAmountStep asset={asset} recipient={recipient} {...(quantity !== undefined ? { initialQuantity: quantity } : {})}
    onReview={(typed) => { setQuantity(typed); setIsReviewing(true); }} onBack={() => setRecipient(undefined)} />;
}
