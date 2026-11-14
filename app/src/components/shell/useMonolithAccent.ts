import { useEffect, useState } from 'react';
import { readCssColor } from './webglHelpers';

const ACCENT_TOKEN = '--accent-signal';
const toHexChannel = (channel: number) => Math.round(channel * 255).toString(16).padStart(2, '0');

// The monolith's light is the theme's accent (2026-11-10, direct request: Cobalt's cube light goes blue). three.js does
// not parse oklch, so the token is resolved through a canvas into a hex string; read at mount, then followed live
// through the same attributes useMonolithAppearance watches.
function readAccent(): string {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (context === null) throw new Error('useMonolithAccent: a 2d canvas context is unavailable');
  const value = getComputedStyle(document.documentElement).getPropertyValue(ACCENT_TOKEN);
  const [red, green, blue] = readCssColor(value, context);
  return `#${toHexChannel(red)}${toHexChannel(green)}${toHexChannel(blue)}`;
}

export function useMonolithAccent(): string {
  const [accent, setAccent] = useState(readAccent);
  useEffect(() => {
    const observer = new MutationObserver(() => setAccent(readAccent()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-astryx-theme'] });
    return () => observer.disconnect();
  }, []);
  return accent;
}
