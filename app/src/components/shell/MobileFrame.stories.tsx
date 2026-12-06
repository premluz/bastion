import type { Meta, StoryObj } from '@storybook/react-vite';
import { MobileFrame } from './MobileFrame';

// The mobile counterpart to Merlin's Shell/Frame story: the whole app shell,
// not a page gallery. Pages (Home/Assets today, Markets/Trade/Assets later)
// are reached by tapping the TabBar inside the rendered canvas, the same way
// Merlin's Discover is reached by clicking its nav inside Shell/Frame —
// deliberately NOT standalone per-page stories.
//
// Theme comes from the toolbar's own global (see .storybook/preview.ts's
// decorator, which sets data-theme from context.globals.theme). No story here
// pins `globals.theme`: pinning it at meta level locks the toolbar selector
// for that story, which is what previously made the theme switcher look
// disabled.
const meta: Meta<typeof MobileFrame> = {
  title: 'Shell/MobileFrame',
  component: MobileFrame,
  parameters: { layout: 'fullscreen' },
};
export default meta;
type Story = StoryObj<typeof MobileFrame>;

// First in the file, so Storybook opens on it (2026-11-07, direct request: the default for dev and for the build); the
// stories of one component keep their file order.
// The same home with the dock's menus as a stack of round buttons and labels, no pane (2026-11-07, direct feedback).
export const AttentionHomeMonolithRecentStackMenu: Story = { args: { homeVariant: 'attention', orbVariant: 'monolith', homeContent: 'recent', menuVariant: 'stack' } };
// The same home with Home and Explore on a pill in place of the menu button (holding it opens the actions), the alert
// floating just above the dock, and the agent home's texture at the top (2026-11-14, direct request with a mock).
export const TabsHome: Story = { args: { homeVariant: 'attention', orbVariant: 'monolith', homeContent: 'recent', menuVariant: 'stack', dockVariant: 'tabs' } };
// The tabs home with the total, its chart and the two accounts as one card, swiped to Insights and Market pulse (2026-12-05,
// direct request with a brief).
export const TabsHomeSlides: Story = { args: { ...TabsHome.args, homeLayout: 'slides' } };
// The same slides at the full pane width, no peek, with dots (2026-12-06, direct request).
export const TabsHomePages: Story = { args: { ...TabsHome.args, homeLayout: 'pages' } };
export const Default: Story = {};
// Agent-first home (2026-10-09): assistant suggestions instead of the coin
// list, and a sleeping orb dock that wakes in place.
export const AgentHome: Story = { args: { homeVariant: 'agent' } };
// Glow home (2026-10-10): the agent home's page over a glow dock; swipe up on the glow
// (or tap it) and the dock morphs into the composer, the glow filling the screen.
export const GlowHome: Story = { args: { homeVariant: 'glow' } };
export const AttentionHome: Story = { args: { homeVariant: 'attention' } };
// The same home with the Bastion monolith in the bottom-right slot instead of the plasma orb.
export const AttentionHomeMonolith: Story = { args: { homeVariant: 'attention', orbVariant: 'monolith' } };
// The monolith home with the alert banner shown, the recent transactions in place of the insights, and no promotion.
export const AttentionHomeMonolithRecent: Story = { args: { homeVariant: 'attention', orbVariant: 'monolith', homeContent: 'recent' } };
export const ClassicNavigation: Story = { args: { navigationVariant: 'classic' } };
export const BuyEth: Story = { args: { initialPurchaseQuery: 'I want to buy ETH for $800.' } };
export const AccountMenu: Story = { args: { initialAccountView: 'menu' } };
export const YourAccounts: Story = { args: { initialAccountView: 'accounts' } };
export const EditAccount: Story = { args: { initialAccountView: 'edit' } };
export const AddAccount: Story = { args: { initialAccountView: 'add' } };
export const History: Story = { args: { initialAccountView: 'history' } };

// Entry-state variants, not page variants — each opens the shell in one of
// its three assistant modes so the composer/conversation transitions are
// reachable directly instead of only by clicking through.
export const ComposerOpen: Story = { args: { initialMode: 'composer' } };

export const ConversationMode: Story = {
  args: { initialMode: 'conversation', initialMessages: ['Show my holdings.'] },
};

export const SendToDaniel: Story = { args: { initialMode: 'composer', initialMessages: ['Send $50 to Daniel for coffee'] } };
export const ReviewPaymentRequest: Story = { args: { initialMode: 'composer', initialMessages: ['Review Priya’s payment request'] } };
export const SendToDanielOverlay: Story = { args: { initialMode: 'composer', initialMessages: ['Send $50 to Daniel for coffee'], sendPresentation: 'overlay' } };
