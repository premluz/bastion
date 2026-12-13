import type { Meta, StoryObj } from '@storybook/react-vite';
import { classifyInput } from '../../engine/assistantIntent';
import { heldAssets, tradableAssets } from '../../engine/walletAssets';
import { AssistantPredictions } from './AssistantPredictions';

const noop = () => undefined;
const rowsFor = (query: string) => classifyInput(query, { tradable: tradableAssets(), held: heldAssets() }).results.map((row) => ({ row, leaving: false }));

// The rows the assistant's field offers while typing (GlowDock mounts them over the composer): a bare asset name, a lone
// verb, and a verb waiting for who or what.
const meta: Meta<typeof AssistantPredictions> = {
  title: 'Shell/AssistantPredictions',
  component: AssistantPredictions,
  args: { onChoose: noop, onExited: noop },
};
export default meta;
type Story = StoryObj<typeof AssistantPredictions>;
export const AssetName: Story = { args: { rows: rowsFor('ETH') } };
export const LoneVerb: Story = { args: { rows: rowsFor('Send') } };
export const SendTo: Story = { args: { rows: rowsFor('Send to ') } };
