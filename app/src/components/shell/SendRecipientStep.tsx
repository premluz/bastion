import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Item } from '@astryxdesign/core/Item';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { MagnifyingGlassIcon, WalletIcon } from '@heroicons/react/24/outline';
import type { AssetDetail } from '../../engine/assetDetail';
import { shortAddress } from '../../engine/receiveNetworks';
import { isAddress, matchRecipients, type SendRecipient } from '../../engine/sendRecipient';
import { FlowStep } from './FlowLayer';
import { PersonInitials } from './HistoryLeading';
import historyStyles from './HistoryItem.module.css';
import { notifyShell } from './PrototypeNotice';
import pressStyles from '../../theme/press.module.css';
import searchStyles from './SearchFlow.module.css';
import styles from './SendRecipientStep.module.css';

const rowClass = `${searchStyles.row} ${pressStyles.press}`;

// Reads the clipboard into the field; a refusal (permission, unsupported WebView) is shown, never swallowed.
async function pasteInto(setQuery: (text: string) => void) {
  try {
    setQuery((await navigator.clipboard.readText()).trim());
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    notifyShell(`Couldn’t read the clipboard: ${reason}`);
  }
}

// Who a Send goes to (2026-11-19, direct feedback): a full-height pick list, not a "To" field beside a number pad.
export function SendRecipientStep({ asset, onPick, onBack }: { asset: AssetDetail; onPick: (recipient: SendRecipient) => void; onBack: () => void }) {
  const [query, setQuery] = useState('');
  const typed = query.trim();
  const people = matchRecipients(query);
  const showAddress = isAddress(query);
  return <FlowStep header={{ title: `Send ${asset.symbol}`, leading: 'back', onLeadingClick: onBack }}>
    <div className={styles.field}>
      <div className={styles.input}>
        <TextInput label="To" isLabelHidden placeholder="Name or address" value={query} onChange={setQuery} hasClear
          startIcon={<Icon icon={MagnifyingGlassIcon} size="sm" />} className={searchStyles.field} />
      </div>
      <Button label="Paste" size="sm" variant="secondary" className={styles.paste} onClick={() => void pasteInto(setQuery)} />
    </div>
    <section className={searchStyles.section} aria-label={typed ? 'Results' : 'Recent'}>
      {!typed && <div className={searchStyles.sectionHeader}><Text type="large" weight="medium">Recent</Text></div>}
      {showAddress && <Item className={rowClass} label={`Send to ${shortAddress(typed)}`} description="Address"
        onClick={() => onPick({ kind: 'address', address: typed })}
        startContent={<span className={historyStyles.asset} data-icon=""><Icon icon={WalletIcon} size="sm" /></span>} />}
      {people.map((person) => person.kind === 'person' && <Item key={person.id} className={rowClass} label={person.name} description="Bastion user"
        onClick={() => onPick(person)} startContent={<span className={historyStyles.asset}><PersonInitials name={person.name} /></span>} />)}
      {typed && !showAddress && people.length === 0
        && <Text type="body" color="secondary">No one matches “{typed}”. Paste or type a full address.</Text>}
    </section>
  </FlowStep>;
}
