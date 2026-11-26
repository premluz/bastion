import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Text } from '@astryxdesign/core/Text';
import { AdjustmentsHorizontalIcon, ArrowsUpDownIcon } from '@heroicons/react/24/outline';
import type { FlowParams } from '../../engine/stores/flowStore';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { AmountKeypad } from './AmountKeypad';
import { AssetPicker } from './AssetPicker';
import { formatQuantity, formatUsd } from './assetFormat';
import { FlowStep } from './FlowLayer';
import { notifyShell } from './PrototypeNotice';
import { AUTO_TRADE_SETTINGS, TradeSettingsSheet, type TradeSettings } from './TradeSettingsSheet';
import { TradeSideCard } from './TradeSideCard';
import { useTrade } from './useTrade';
import navStyles from '../../theme/navButton.module.css';
import flowStyles from './MoneyFlows.module.css';
import styles from './TradeFlow.module.css';

const SHARES = [{ label: '25%', fraction: 0.25 }, { label: '50%', fraction: 0.5 }, { label: 'Max', fraction: 1 }] as const;

// Trade (2026-11-06, after the references'): what is paid over what is received, a flip between them, the amount on the
// keypad or as a share of the holding, and settings. Review swaps on the simulated ledger at the quoted rate (2026-11-20)
// and says what was done (CLAUDE.md §1).
export function TradeFlow({ params, onClose }: { params: FlowParams; onClose: () => void }) {
  const trade = useTrade(params);
  const [picking, setPicking] = useState<'pay' | 'receive' | null>(null);
  const [settings, setSettings] = useState<TradeSettings>(AUTO_TRADE_SETTINGS);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  if (picking) {
    return <FlowStep header={{ title: picking === 'pay' ? 'You pay' : 'You receive', leading: 'back', onLeadingClick: () => setPicking(null) }}>
      <AssetPicker assets={picking === 'pay' ? trade.payChoices : trade.receiveChoices} mode={picking === 'pay' ? 'held' : 'market'}
        selectedId={(picking === 'pay' ? trade.pay : trade.receive).id}
        onPick={(asset) => { trade.pick(picking, asset); setPicking(null); }} />
    </FlowStep>;
  }
  return <>
    <TradeForm trade={trade} onPick={setPicking} onSettings={() => setIsSettingsOpen(true)} onClose={onClose} />
    {isSettingsOpen && <TradeSettingsSheet settings={settings} onChange={setSettings} onClose={() => setIsSettingsOpen(false)} />}
  </>;
}

function TradeForm({ trade, onPick, onSettings, onClose }: { trade: ReturnType<typeof useTrade>; onPick: (side: 'pay' | 'receive') => void;
  onSettings: () => void; onClose: () => void }) {
  const { quote } = trade;
  const run = useLedgerStore((state) => state.run);
  const review = () => {
    if (!quote) return;
    const paid = { assetId: trade.pay.id, symbol: trade.pay.symbol, quantity: Number(trade.amount), price: trade.pay.price };
    const received = { assetId: trade.receive.id, symbol: trade.receive.symbol, quantity: quote.receiveAmount, price: trade.receive.price };
    const result = run({ type: 'swap', pay: paid, receive: received });
    if (!result.ok) { notifyShell(result.reason); return; }
    notifyShell(`Swapped ${formatQuantity(paid.quantity, paid.symbol)} for ${formatQuantity(Number(quote.receiveAmount.toPrecision(6)), received.symbol)}.`);
    onClose();
  };
  return <FlowStep header={{ title: 'Trade', leading: 'close', onLeadingClick: onClose,
      trailing: <IconButton label="Trade settings" variant="secondary" className={navStyles.navButton}
        icon={<Icon icon={AdjustmentsHorizontalIcon} size="lg" />} onClick={onSettings} /> }}
      footer={<>
        <div className={flowStyles.presets}>
          {SHARES.map(({ label, fraction }) => <Button key={label} label={label} variant="secondary" className={flowStyles.preset}
            isDisabled={trade.held <= 0} onClick={() => trade.share(fraction)} />)}
        </div>
        <AmountKeypad onKey={trade.press} />
        <Button label={trade.isOver ? `Not enough ${trade.pay.symbol}` : 'Review'} variant="primary" className={flowStyles.primary}
          isDisabled={!quote || trade.isOver} onClick={review} />
      </>}>
      <div className={styles.sides}>
        <TradeSideCard label="You pay" asset={trade.pay} amount={trade.amount} isActive onPickAsset={() => onPick('pay')}
          caption={`${formatQuantity(trade.held, trade.pay.symbol)} available`} />
        <IconButton label="Flip" variant="secondary" className={styles.flip} icon={<Icon icon={ArrowsUpDownIcon} size="sm" />}
          isDisabled={!trade.canFlip} onClick={trade.flip} />
        <TradeSideCard label="You receive" asset={trade.receive} isActive={false} onPickAsset={() => onPick('receive')}
          amount={quote ? Number(quote.receiveAmount.toPrecision(6)).toLocaleString('en-US', { maximumFractionDigits: 6 }) : ''} caption={formatUsd(quote?.receiveValue ?? 0)} />
      </div>
      {quote && <Text type="supporting" color="secondary" hasTabularNumbers className={styles.quote}>
        1 {trade.pay.symbol} ≈ {Number(quote.rate.toPrecision(6)).toLocaleString('en-US')} {trade.receive.symbol} · fee {formatUsd(quote.fee)} · simulated
      </Text>}
    </FlowStep>;
}
