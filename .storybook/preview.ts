import type { Preview } from '@storybook/react-vite';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/theme.css';
import '@astryxdesign/theme-stone/theme.css';
import '../app/src/theme/tokens.base.css';
import '../app/src/theme/theme.default.css';
import '../app/src/theme/theme.ops-dark.css';
import '../app/src/theme/theme.glass.css';
import '../app/src/theme/theme.glass-light.css';
import '../app/src/theme/theme.safe-one.css';
import '../app/src/theme/theme.bastion.css';
import '../app/src/theme/theme.bastion-light.css';
import '../app/src/theme/theme.bastion-aura.css';
import '../app/src/theme/theme.bastion-aura-light.css';
import '../app/src/theme/theme.bastion-pastel.css';
import '../app/src/theme/theme.bastion-cobalt.css';
import '../app/src/theme/theme.bastion-cobalt-light.css';
import '../app/src/theme/theme.bastion-cobalt-square.css';
import '../app/src/theme/theme.bastion-aura-square.css';
import '../app/src/theme/theme.bastion-aura-steady.css';
import '../app/src/theme/aura.css';
// Theme-agnostic mobile shell tokens (sizing/motion aliases shared by every
// registered theme) — loaded here rather than from a component so the shell
// has its chrome tokens regardless of which components a story mounts.
import '../app/src/theme/shell.css';
import '../app/src/theme/shell-layout.css';
import '../app/src/theme/shell-deck.css';
import '../app/src/theme/shell-motion.css';
import '../app/src/theme/material.liquid.css';
import '../app/src/theme/trend-colors.css';
import '../app/src/theme/primary-state.css';
import { startSafeAreaPadding } from '../app/src/engine/stores/safeAreaPaddingStore';
import { startSubtleCents } from '../app/src/engine/stores/subtleCentsStore';

startSafeAreaPadding();
// The app starts it in main.tsx; without it here the cents setting never reaches the root, so stories always drew them subtle.
startSubtleCents();

const LIQUID_THEMES: Partial<Record<string, string>> = { liquid: 'bastion-aura', 'liquid-light': 'bastion-aura-light' };

const preview: Preview = {
  parameters: {
    controls: { expanded: true },
    // Storybook opens on the first story in the sidebar order: Shell, then MobileFrame, whose stories file leads with the
    // story that is the default (2026-11-07, direct request). Everything else keeps its default order.
    options: { storySort: { order: ['Shell', ['MobileFrame']] } },
  },
  globalTypes: {
    theme: {
      description: 'Meridian semantic theme',
      toolbar: {
        title: 'Theme',
        icon: 'paintbrush',
        items: [
          { value: 'default', title: 'default' },
          { value: 'ops-dark', title: 'ops-dark' },
          { value: 'glass', title: 'glass' },
          { value: 'glass-light', title: 'glass-light' },
          { value: 'safe-one', title: 'safe-one' },
          { value: 'bastion', title: 'bastion' },
          { value: 'bastion-light', title: 'bastion-light' },
          { value: 'bastion-aura', title: 'bastion-aura' },
          { value: 'bastion-aura-square', title: 'bastion-aura-square' },
          { value: 'bastion-aura-steady', title: 'bastion-aura-steady' },
          { value: 'bastion-aura-light', title: 'bastion-aura-light' },
          { value: 'bastion-pastel', title: 'bastion-pastel' },
          { value: 'bastion-cobalt', title: 'bastion-cobalt' },
          { value: 'bastion-cobalt-light', title: 'bastion-cobalt-light' },
          { value: 'bastion-cobalt-square', title: 'bastion-cobalt-square' },
          { value: 'liquid', title: 'liquid' },
          { value: 'liquid-light', title: 'liquid-light' },
        ],
        dynamicTitle: true,
      },
    },
    astryxTheme: {
      description: 'Astryx stock theme',
      toolbar: {
        title: 'Astryx theme',
        icon: 'component',
        items: [
          { value: 'neutral', title: 'neutral' },
          { value: 'stone', title: 'stone' },
        ],
        dynamicTitle: true,
      },
    },
    astryxScheme: {
      description: "Astryx's own light-dark() color-scheme (unmapped variables only — Meridian's bridge always stays dark)",
      toolbar: {
        title: 'Astryx scheme',
        icon: 'mirror',
        items: [
          { value: 'dark', title: 'dark' },
          { value: 'light', title: 'light' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'bastion-cobalt',
    astryxTheme: 'neutral',
    astryxScheme: 'dark',
  },
  decorators: [
    (Story, context) => {
      const choice = String(context.globals.theme ?? 'bastion-cobalt');
      // Liquid is a material over Aura's two themes (engine/appearance.ts materialFor), not a theme file of its own.
      const liquid = LIQUID_THEMES[choice];
      const theme = liquid ?? choice;
      document.documentElement.setAttribute('data-theme', theme);
      if (liquid) document.documentElement.setAttribute('data-material', 'liquid');
      else document.documentElement.removeAttribute('data-material');
      document.documentElement.setAttribute('data-astryx-theme', String(context.globals.astryxTheme ?? 'neutral'));
      // ops-dark/glass/glass-light are scheme-locked in their own CSS
      // (dark, dark, and light respectively) —
      // the astryxScheme toggle only has meaning under theme=default. Clearing
      // the inline style lets their stylesheet rule apply unimpeded; setting it
      // only for 'default' is what makes the toggle work there.
      document.documentElement.style.colorScheme = theme === 'default' ? String(context.globals.astryxScheme ?? 'dark') : '';
      return Story();
    },
  ],
};

export default preview;
