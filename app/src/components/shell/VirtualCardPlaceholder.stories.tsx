import type { Meta, StoryObj } from '@storybook/react-vite';
import { VirtualCardPlaceholder } from './VirtualCardPlaceholder';
import styles from './VirtualCardPlaceholder.module.css';
const meta: Meta<typeof VirtualCardPlaceholder> = { title: 'Shell/VirtualCardPlaceholder', component: VirtualCardPlaceholder,
  args: { lastFourDigits: '4242' },
  decorators: [(Story) => <div className={styles.storyStage}><Story /></div>] };
export default meta;
type Story = StoryObj<typeof VirtualCardPlaceholder>;
export const Default: Story = {};
