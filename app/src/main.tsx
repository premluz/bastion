import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/theme.css';
import '@astryxdesign/theme-stone/theme.css';
import './theme/tokens.base.css';
import './theme/theme.default.css';
import './theme/theme.ops-dark.css';
import './theme/theme.glass.css';
import './theme/theme.glass-light.css';
import './theme/theme.safe-one.css';
import './theme/theme.bastion.css';
import './theme/theme.bastion-light.css';
import './theme/theme.bastion-aura.css';
import './theme/theme.bastion-aura-light.css';
import './theme/theme.bastion-pastel.css';
import './theme/theme.bastion-cobalt.css';
import './theme/theme.bastion-cobalt-light.css';
import './theme/theme.bastion-cobalt-square.css';
import './theme/theme.bastion-aura-square.css';
import './theme/theme.bastion-aura-steady.css';
import './theme/aura.css';
import './theme/shell.css';
import './theme/shell-layout.css';
import './theme/shell-deck.css';
import './theme/shell-motion.css';
import './theme/material.liquid.css';
import './theme/trend-colors.css';
import './theme/input-modality.css';
import './theme/primary-state.css';
import { MobileFrame } from './components/shell/MobileFrame';
import { startAppearance } from './engine/stores/appearanceStore';
import { startTooltips } from './engine/stores/tooltipsStore';
import { startSafeAreaPadding } from './engine/stores/safeAreaPaddingStore';
import { startSubtleCents } from './engine/stores/subtleCentsStore';
import { startTrendColors } from './engine/stores/trendColorsStore';
import { startInputModality } from './engine/inputModality';

// The app shell — the one place a screen is mounted from application code
// (CLAUDE.md §2.1). Theme is set statically on <html> in index.html
// (data-theme="bastion"); every other registered theme stays loaded so a
// theme switch remains a pure attribute change.
// The deployed app opens on the tabs home: the attention home with the Bastion monolith and Home/Explore on the dock's
// pill, matching Shell/MobileFrame's TabsHome story (2026-11-19, direct request; supersedes the stack-menu home of
// 2026-11-07, which stays as the AttentionHomeMonolithRecentStackMenu story). The assets home stays MobileFrame's default.
startAppearance();
startTooltips();
startSafeAreaPadding();
startSubtleCents();
startTrendColors();
startInputModality();
const root = document.getElementById('root');
if (!root) throw new Error('index.html is missing its #root mount point.');
createRoot(root).render(
  <StrictMode>
    <MobileFrame homeVariant="attention" orbVariant="monolith" homeContent="recent" menuVariant="stack" dockVariant="tabs" homeLayout="slides" />
  </StrictMode>,
);
