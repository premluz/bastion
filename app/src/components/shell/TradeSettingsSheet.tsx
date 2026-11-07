import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Item } from '@astryxdesign/core/Item';
import { Text } from '@astryxdesign/core/Text';
import { CheckIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { Sheet } from './Sheet';
import { SheetHeader } from './SheetHeader';
import flowStyles from './MoneyFlows.module.css';
import styles from './TradeFlow.module.css';

export type TradeSettingId = 'slippage' | 'priority' | 'tip';
/** Each setting is automatic, or one of its presets. */
export type TradeSettings = Record<TradeSettingId, string | null>;
export const AUTO_TRADE_SETTINGS: TradeSettings = { slippage: null, priority: null, tip: null };

const SETTINGS: { id: TradeSettingId; label: string; auto: string; presets: string[]; note?: string }[] = [
  { id: 'slippage', label: 'Slippage', auto: 'Finds the lowest slippage for a successful trade.', presets: ['0.5%', '1%', '2%'],
    note: 'The trade fails if the price moves more than this. Too high a value can mean an unfavourable trade.' },
  { id: 'priority', label: 'Priority fee', auto: 'Calculates the fee from network conditions.', presets: ['Low', 'Medium', 'High'] },
  { id: 'tip', label: 'Tip', auto: 'Calculates the tip from network conditions.', presets: ['Low', 'Medium', 'High'] },
];

// Trade settings (2026-11-06, after the references'): the three settings as rows, each opening its own choice — Auto, or a
// preset — in the same sheet, with back to the list. Simulated, like the trade they tune.
export function TradeSettingsSheet({ settings, onChange, onClose }: { settings: TradeSettings; onChange: (settings: TradeSettings) => void; onClose: () => void }) {
  const [openId, setOpenId] = useState<TradeSettingId | null>(null);
  const open = SETTINGS.find((setting) => setting.id === openId);
  return <Sheet isFloating size="auto" aria-label="Trade settings" onClose={onClose}>
    {(close) => open ? <>
      <SheetHeader title={open.label} leading="back" onLeadingClick={() => setOpenId(null)} />
      <div className={flowStyles.choices}>
        <Item className={flowStyles.choice} label="Auto" description={open.auto} onClick={() => onChange({ ...settings, [open.id]: null })}
          {...(settings[open.id] === null ? { endContent: <Icon icon={CheckIcon} size="sm" aria-label="Selected" /> } : {})} />
        <div className={flowStyles.presets}>
          {open.presets.map((preset) => <Button key={preset} label={preset} className={flowStyles.preset}
            variant={settings[open.id] === preset ? 'primary' : 'secondary'} onClick={() => onChange({ ...settings, [open.id]: preset })} />)}
        </div>
        {open.note && <Text type="supporting" color="secondary" className={styles.settingNote}>{open.note}</Text>}
        <Button label="Done" variant="primary" className={flowStyles.primary} onClick={() => setOpenId(null)} />
      </div>
    </> : <>
      <SheetHeader title="Settings" leading="close" onLeadingClick={close} />
      <div className={flowStyles.choices}>
        {SETTINGS.map((setting) => <Item key={setting.id} className={flowStyles.choice} label={setting.label} onClick={() => setOpenId(setting.id)}
          endContent={<span className={styles.settingValue}><Text type="body" color="secondary">{settings[setting.id] ?? 'Auto'}</Text>
            <Icon icon={ChevronRightIcon} size="sm" /></span>} />)}
      </div>
    </>}
  </Sheet>;
}
