import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Text } from '@astryxdesign/core/Text';
import { DocumentDuplicateIcon, QrCodeIcon } from '@heroicons/react/24/outline';
import { receiveNetworks, shortAddress, type ReceiveNetwork } from '../../engine/receiveNetworks';
import { AssetLogo } from '../nodes/AssetLogo';
import { FlowStep } from './FlowLayer';
import { notifyShell } from './PrototypeNotice';
import { Sheet } from './Sheet';
import { SheetHeader } from './SheetHeader';
import styles from './ReceiveFlow.module.css';

async function copyAddress(network: ReceiveNetwork) {
  try {
    await navigator.clipboard.writeText(network.address);
    notifyShell(`${network.name} address copied`);
  } catch (error) {
    notifyShell('Couldn’t copy — select the address and copy it instead');
    console.error(`Copying the ${network.name} address failed.`, error);
  }
}

// Receive (2026-11-06, after the references'): one card per network, its address shortened, with copy and show. Show
// opens the full address to read out or select; the prototype draws no QR code (a made-up one could be scanned), it says
// so instead. The addresses are simulated (universe/networks.json).
export function ReceiveFlow({ onClose }: { onClose: () => void }) {
  const [shown, setShown] = useState<ReceiveNetwork | null>(null);
  return <>
    <FlowStep header={{ title: 'Receive', leading: 'close', onLeadingClick: onClose }}>
      <ul className={styles.list}>
        {receiveNetworks().map((network) => <li key={network.id} className={styles.card}>
          <AssetLogo id={network.logo} />
          <span className={styles.text}>
            <span className={styles.name}>
              <Text type="body" weight="medium">{network.name}</Text>
              {network.tag && <Text type="supporting" color="secondary" className={styles.tag}>{network.tag}</Text>}
            </span>
            <Text type="supporting" color="secondary" hasTabularNumbers>{shortAddress(network.address)}</Text>
          </span>
          <IconButton label={`Show ${network.name} address`} variant="ghost" icon={<Icon icon={QrCodeIcon} />} onClick={() => setShown(network)} />
          <IconButton label={`Copy ${network.name} address`} variant="ghost" icon={<Icon icon={DocumentDuplicateIcon} />}
            onClick={() => { void copyAddress(network); }} />
        </li>)}
      </ul>
    </FlowStep>
    {shown && <Sheet isFloating size="auto" aria-label={`${shown.name} address`} onClose={() => setShown(null)}>
      {(close) => <>
        <SheetHeader title={shown.tag ? `${shown.name} · ${shown.tag}` : shown.name} leading="close" onLeadingClick={close} />
        <div className={styles.sheetBody}>
          <Text type="body" hasTabularNumbers className={styles.address}>{shown.address}</Text>
          <Text type="supporting" color="secondary">A simulated address: nothing sent to it arrives. QR codes aren’t drawn in the prototype.</Text>
          <Button label="Copy address" variant="secondary" icon={<Icon icon={DocumentDuplicateIcon} />} onClick={() => { void copyAddress(shown); }} />
        </div>
      </>}
    </Sheet>}
  </>;
}
