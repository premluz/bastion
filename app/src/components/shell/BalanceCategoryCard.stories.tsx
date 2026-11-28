import type { Meta, StoryObj } from '@storybook/react-vite';
import { BalanceCategoryCard } from './BalanceCategoryCard';

const meta: Meta<typeof BalanceCategoryCard> = { title: 'Shell/BalanceCategoryCard', component: BalanceCategoryCard };
export default meta;
type Story = StoryObj<typeof BalanceCategoryCard>;

export const Up: Story = { args: { label: 'Crypto', value: 2244, changePercent: 1.41 } };
export const Down: Story = { args: { label: 'Money', value: 812.4, changePercent: -1.49 } };
