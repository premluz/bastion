import networksJson from '../../universe/networks.json';

// Where the wallet can receive (2026-11-06, the Receive journey): one address per network. Simulated like every balance in
// this prototype — nothing sent to these arrives anywhere.

export interface ReceiveNetwork {
  id: string;
  name: string;
  /** A second label for networks with more than one address format (Bitcoin's Taproot and Native SegWit). */
  tag?: string;
  /** The asset whose artwork marks the network. */
  logo: string;
  address: string;
}

const NETWORKS = Object.entries(networksJson as Record<string, Omit<ReceiveNetwork, 'id'>>).map(([id, network]) => ({ id, ...network }));

export function receiveNetworks(): ReceiveNetwork[] {
  return NETWORKS;
}

/** The address shortened to its first and last characters, as wallets show it: 0x7C0e…aFd3. */
export function shortAddress(address: string, edge = 4): string {
  const head = address.startsWith('0x') ? edge + 2 : edge;
  return address.length <= head + edge + 1 ? address : `${address.slice(0, head)}…${address.slice(-edge)}`;
}
