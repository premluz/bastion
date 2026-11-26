import type { Meta, StoryObj } from '@storybook/react-vite';
import { SceneFollowUps } from './SceneFollowUps';

// A scene's suggested next questions, as they stand under the latest answer in the chat (useTranscriptNodes.tsx).
const meta: Meta<typeof SceneFollowUps> = {
  title: 'Shell/SceneFollowUps',
  component: SceneFollowUps,
  args: { onAsk: () => undefined },
};
export default meta;
type Story = StoryObj<typeof SceneFollowUps>;
export const Two: Story = { args: { followUps: [
  { label: 'Why is Toncoin moving?', intent: 'why is toncoin moving' },
  { label: 'Compare their risk and return', intent: 'compare their risk and return' },
] } };
export const Wrapping: Story = { args: { followUps: [
  { label: 'Why is Toncoin moving?', intent: 'why is toncoin moving' },
  { label: 'Compare their risk and return', intent: 'compare their risk and return' },
  { label: 'Back to opportunities', intent: 'show me market opportunities' },
] } };
