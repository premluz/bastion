import type { Meta, StoryObj } from '@storybook/react-vite';
import { AccordionSection } from './AccordionSection';
const meta: Meta<typeof AccordionSection> = { title: 'Nodes/AccordionSection', component: AccordionSection,
  args: { title: 'Crypto', value: '$5,912.40', changePercent: 6.31, defaultOpen: true, children: 'Holdings in this section' } };
export default meta;
type Story = StoryObj<typeof AccordionSection>;
export const Open: Story = {};
export const Closed: Story = { args: { defaultOpen: false } };
export const Falling: Story = { args: { title: 'Stocks', changePercent: -2.14 } };
