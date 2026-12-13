import { Text } from '@astryxdesign/core/Text';
import { Item } from '@astryxdesign/core/Item';
import { Switch } from '@astryxdesign/core/Switch';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { useShowTouchesStore } from '../../engine/stores/showTouchesStore';
import { useSimulatedKeyboardStore } from '../../engine/stores/simulatedKeyboardStore';
import { useTooltipsStore } from '../../engine/stores/tooltipsStore';
import { useSafeAreaPaddingStore } from '../../engine/stores/safeAreaPaddingStore';
import { useSubtleCentsStore } from '../../engine/stores/subtleCentsStore';
import { useTrendColorsStore } from '../../engine/stores/trendColorsStore';
import { useHomeDotsStore } from '../../engine/stores/homeDotsStore';
import { useFullScreenConfirmStore } from '../../engine/stores/fullScreenConfirmStore';
import { useSlideConfirmStore } from '../../engine/stores/slideConfirmStore';
import { useAppearanceStore } from '../../engine/stores/appearanceStore';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { PALETTES, PALETTE_LABELS, isPalette } from '../../engine/appearance';
import type { HistoryEntry } from '../../contracts/props/history-item';
import type { AccountScreen, PreviewAccount } from './accountTypes';
import { formatHistoryAmount } from './accountHistory';
import { InstallAppRow } from './InstallAppRow';
import { notifyShell } from './PrototypeNotice';
import styles from './AccountPages.module.css';

const copy: Partial<Record<AccountScreen, [string, string]>> = {
  profile: ['@bastion.demo', 'Your Bastion demo profile'],
  chats: ['No saved chats yet', 'Your conversations will appear here.'],
  watchlist: ['Your watchlist is empty', 'Assets you follow will appear here.'],
  help: ['Welcome to Bastion', 'Explore your accounts and activity. This preview uses simulated data.'],
};

export function AccountInfoPage({ screen, account, entry, update }: {
  screen: AccountScreen; account: PreviewAccount; entry: HistoryEntry | undefined;
  update: (patch: Partial<PreviewAccount>) => void;
}) {
  const showTouches = useShowTouchesStore();
  const simulatedKeyboard = useSimulatedKeyboardStore();
  const tooltips = useTooltipsStore();
  const safeAreaPadding = useSafeAreaPaddingStore();
  const subtleCents = useSubtleCentsStore();
  const trendColors = useTrendColorsStore();
  const homeDots = useHomeDotsStore();
  const fullScreenConfirm = useFullScreenConfirmStore();
  const slideConfirm = useSlideConfirmStore();
  const appearance = useAppearanceStore();
  const resetLedger = useLedgerStore((state) => state.reset);
  return <div className={styles.body}>
    {screen === 'addresses' && <><Text color="secondary">Demo addresses for {account.name}</Text>
      <Item className={styles.row} label="Ethereum" description="0x7c0e…afd3" />
      <Item className={styles.row} label="Solana" description="7YkP…c9mQ" /></>}
    {screen === 'settings' && <>
      <SegmentedControl label="Theme" value={appearance.palette}
        onChange={(value) => { if (isPalette(value)) appearance.setPalette(value); }}>
        {PALETTES.map((palette) => <SegmentedControlItem key={palette} value={palette} label={PALETTE_LABELS[palette]} />)}
      </SegmentedControl>
      <Switch label="Dark mode" description="Turn off for the light theme."
        value={appearance.appearance === 'dark'} onChange={(dark) => appearance.setAppearance(dark ? 'dark' : 'light')} />
      <Switch label="Subtle cents" description="Show the decimals of an amount smaller and quieter."
        value={subtleCents.enabled} onChange={subtleCents.setEnabled} />
      <Switch label="Green and red charts" description="Draw a price chart's line and glow in green when it rose, red when it fell."
        value={trendColors.directional} onChange={trendColors.setDirectional} />
      <Switch label="Home carousel dots" description="Show the home slides full width with dots, instead of the next one peeking in."
        value={homeDots.enabled} onChange={homeDots.setEnabled} />
      <Switch label="Full-screen confirmation" description="Open a chat transfer's confirmation as its own screen, then return it to the chat."
        value={fullScreenConfirm.enabled} onChange={fullScreenConfirm.setEnabled} />
      <Switch label="Slide to confirm" description="Confirm a transfer by sliding across. Off: the Confirm button."
        value={slideConfirm.enabled} onChange={slideConfirm.setEnabled} />
      <Switch label="Account notifications" value={account.notifications}
        onChange={(notifications) => update({ notifications })} />
      <Switch label="Show touches" description="Draw a dot under each finger, for demos and recordings."
        value={showTouches.enabled} onChange={showTouches.setEnabled} />
      <Switch label="Simulated keyboard" description="Show an iPhone keyboard that types into the focused field, for demos and recordings."
        value={simulatedKeyboard.enabled} onChange={simulatedKeyboard.setEnabled} />
      <Switch label="Tooltips" description="Show helpful tips on controls and chart data."
        value={tooltips.enabled} onChange={tooltips.setEnabled} />
      <Switch label="Safe area padding" description="Keep content clear of the status bar, Dynamic Island, and home indicator."
        value={safeAreaPadding.enabled} onChange={safeAreaPadding.setEnabled} />
      <InstallAppRow />
      {/* The simulation carries on between launches (2026-11-20); this puts balances, holdings and activity back to the seed. */}
      <Item className={styles.row} label="Reset demo data" description="Put balances, holdings and activity back to the start."
        onClick={() => { resetLedger(); notifyShell('Demo data reset.'); }} />
    </>}
    {screen === 'transaction' && entry && <>
      <Text type="display-1">{formatHistoryAmount(entry) || entry.title}</Text>
      {[['Activity', entry.title], ['Details', entry.detail], ['Network', entry.network], ['Status', entry.status],
        ['Date', new Date(entry.occurredAt).toLocaleString('en-US', { timeZone: 'UTC' }) + ' UTC']].map(([label, value]) =>
        <div className={styles.detail} key={label}><Text color="secondary">{label}</Text><Text>{value}</Text></div>)}
    </>}
    {copy[screen] && <><Text type="large">{copy[screen][0]}</Text><Text color="secondary">{copy[screen][1]}</Text></>}
  </div>;
}
