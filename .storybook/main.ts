import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/react-vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const monolithModules = path.resolve(rootDir, '../monolith/node_modules');

const config: StorybookConfig = {
  stories: ['../app/src/**/*.mdx', '../app/src/**/*.stories.@(ts|tsx)'],
  addons: [],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  // Per-entity logo images (AssetLogo.tsx) — drop files in app/public/logos/,
  // named to match the entity id (e.g. nordbond-2029.svg).
  staticDirs: ['../app/public'],
  viteFinal(viteConfig) {
    // MonolithCanvas lazy-loads @bastion/monolith (whose R3F deps live only in monolith/package.json).
    // Deduping and pre-optimizing them at startup prevents Vite's lazy re-optimization from
    // splitting @react-three/fiber's React context ("Hooks can only be used within the Canvas component!").
    return {
      ...viteConfig,
      resolve: {
        ...viteConfig.resolve,
        dedupe: [
          ...(viteConfig.resolve?.dedupe ?? []),
          'react',
          'react-dom',
          'three',
          '@react-three/fiber',
        ],
        alias: [
          ...(Array.isArray(viteConfig.resolve?.alias)
            ? viteConfig.resolve.alias
            : Object.entries(viteConfig.resolve?.alias ?? {}).map(([find, replacement]) => ({ find, replacement }))),
          { find: /^three$/, replacement: path.join(monolithModules, 'three') },
          { find: /^@react-three\/fiber$/, replacement: path.join(monolithModules, '@react-three/fiber') },
          { find: /^@react-three\/drei$/, replacement: path.join(monolithModules, '@react-three/drei') },
          { find: /^@react-three\/postprocessing$/, replacement: path.join(monolithModules, '@react-three/postprocessing') },
          { find: /^postprocessing$/, replacement: path.join(monolithModules, 'postprocessing') },
        ],
      },
      optimizeDeps: {
        ...viteConfig.optimizeDeps,
        include: [
          ...(viteConfig.optimizeDeps?.include ?? []),
          'three',
          '@react-three/fiber',
          '@react-three/drei',
          '@react-three/postprocessing',
          'postprocessing',
        ],
      },
    };
  },
};

export default config;
