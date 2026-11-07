import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { amountText, amountValue, pressKey } from '../../engine/amountInput';
import type { AssetDetail } from '../../engine/assetDetail';
import { resolveAssetDetail } from '../../engine/assetDetail';
import { shortAddress } from '../../engine/receiveNetworks';
import { heldAssets } from '../../engine/walletAssets';
import { AmountDisplay } from './AmountDisplay';
import { AmountKeypad } from './AmountKeypad';
import { AssetPicker } from './AssetPicker';
import { formatQuantity, formatUsd } from './assetFormat';
import { FlowStep } from './FlowLayer';
import { notifyShell } from './PrototypeNotice';
import styles from './MoneyFlows.module.css';

const TOKEN_DECIMALS = 6;

// Send (2026-11-06, after the references'): pick what to send from what is held, then how much and to whom. Simulated:
// Review confirms what would have been sent, and nothing leaves the wallet (CLAUDE.md §1).
export function SendFlow({ assetId, onClose }: { assetId?: string | undefined; onClose: () => void }) {
  const [asset, setAsset] = useState<AssetDetail | undefined>(() => (assetId ? resolveAssetDetail(assetId) : undefined));
  return asset?.position
    ? <SendAmount asset={asset} onBack={() => setAsset(undefined)} onClose={onClose} />
    : <FlowStep header={{ title: 'Send', leading: 'close', onLeadingClick: onClose }}>
      <AssetPicker assets={heldAssets()} mode="held" onPick={setAsset} />
    </FlowStep>;
}

function SendAmount({ asset, onBack, onClose }: { asset: AssetDetail; onBack: () => void; onClose: () => void }) {
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const available = asset.position?.quantity ?? 0;
  const value = amountValue(amount);
  const isOver = value > available;
  const canReview = value > 0 && !isOver && recipient.trim() !== '';
  const review = () => {
    notifyShell(`Simulated: ${formatQuantity(value, asset.symbol)} to ${shortAddress(recipient.trim())}. Nothing left your wallet.`);
    onClose();
  };
  return <FlowStep header={{ title: `Send ${asset.symbol}`, leading: 'back', onLeadingClick: onBack }}
    footer={<>
      <AmountKeypad onKey={(key) => setAmount((current) => pressKey(current, key, TOKEN_DECIMALS))} />
      <Button label="Review" variant="primary" className={styles.primary} isDisabled={!canReview} onClick={review} />
    </>}>
    <TextInput label="To" placeholder="Address or name" value={recipient} onChange={setRecipient} hasClear />
    <AmountDisplay amount={amount} suffix={asset.symbol}
      caption={isOver ? `More than your ${formatQuantity(available, asset.symbol)}` : `≈ ${formatUsd(value * asset.price)}`} />
    <div className={styles.presets}>
      <Button label={`Max · ${formatQuantity(available, asset.symbol)}`} variant="secondary" size="sm" className={styles.preset}
        onClick={() => setAmount(amountText(available, TOKEN_DECIMALS))} />
    </div>
  </FlowStep>;
}
