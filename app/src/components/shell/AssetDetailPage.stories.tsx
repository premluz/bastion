import type { Meta, StoryObj } from '@storybook/react-vite';
import { resolveAssetDetail } from '../../engine/assetDetail';
import { AssetDetailPage } from './AssetDetailPage';

function requireAsset(id: string) {
  const detail = resolveAssetDetail(id);
  if (!detail) throw new Error(`The story's asset "${id}" has no price in the prototype.`);
  return detail;
}

const meta: Meta<typeof AssetDetailPage> = { title: 'Shell/AssetDetailPage', component: AssetDetailPage,
  args: { isClosing: false, onCloseRequest: () => {}, onClose: () => {}, isBackInDock: false } };
export default meta;
type Story = StoryObj<typeof AssetDetailPage>;

/** Held: the position, Send / Receive / Swap in the +, and its history. */
export const Owned: Story = { args: { detail: requireAsset('eth') } };
/** Not held: the market and the assistant's take, with Trade. */
export const NotOwned: Story = { args: { detail: requireAsset('btc') } };
