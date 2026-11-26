import type { Meta, StoryObj } from '@storybook/react-vite';
import { ActionLauncher } from './ActionLauncher';
import { FlowLayer } from './FlowLayer';

const noop = () => undefined;

// The long-press actions screen in its own layer, as ShellOverlays opens it: tabs over the field until typing starts,
// then predictions at the bottom by the field (tests/visual/actionLauncher.spec.ts).
const meta: Meta<typeof ActionLauncher> = {
  title: 'Shell/ActionLauncher',
  component: ActionLauncher,
  parameters: { layout: 'fullscreen' },
  render: () => <FlowLayer aria-label="Actions" isClosing={false} onExited={noop} onDismiss={noop}>
    <ActionLauncher onChoose={noop} onClose={noop} />
  </FlowLayer>,
};
export default meta;
type Story = StoryObj<typeof ActionLauncher>;
export const Default: Story = {};
