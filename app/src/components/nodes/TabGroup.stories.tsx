import type { Meta, StoryObj } from '@storybook/react-vite';
import { TabGroup } from './TabGroup';
const meta: Meta<typeof TabGroup> = { title: 'Nodes/TabGroup', component: TabGroup,
  args: { label: 'Market opportunities', tabs: ['Top movers', 'Breaking out'],
    children: [<p key="movers">Top movers view</p>, <p key="breaking">Breaking out view</p>] } };
export default meta;
type Story = StoryObj<typeof TabGroup>;
export const Default: Story = {};
