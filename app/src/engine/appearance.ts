// Dark / light appearance (2026-10-14, direct feedback: a Settings switch, also
// controlled from the URL so the portfolio page that embeds the app in a frame can
// switch it). Pure parts: which theme file each appearance is, and where a request
// can come from. The store (stores/appearanceStore.ts) applies it.
export type Appearance = 'dark' | 'light';

export const APPEARANCES: readonly Appearance[] = ['dark', 'light'];

// The palette is the theme family a user picks in Settings (2026-11-05, direct request: a theme switcher), the appearance
// is its dark or light side. Pastel is a light-only theme, so its dark side is Aura, its documented dark counterpart.
export type Palette = 'bastion' | 'aura' | 'liquid' | 'pastel' | 'cobalt';

export const PALETTES: readonly Palette[] = ['bastion', 'aura', 'liquid', 'pastel', 'cobalt'];
export const PALETTE_LABELS: Record<Palette, string> = { bastion: 'Bastion', aura: 'Aura', liquid: 'Liquid', pastel: 'Pastel', cobalt: 'Cobalt' };
export const DEFAULT_PALETTE: Palette = 'bastion';

const THEME_FOR: Record<Palette, Record<Appearance, string>> = {
  bastion: { dark: 'bastion', light: 'bastion-light' },
  aura: { dark: 'bastion-aura', light: 'bastion-aura-light' },
  liquid: { dark: 'bastion-aura', light: 'bastion-aura-light' },
  pastel: { dark: 'bastion-aura', light: 'bastion-pastel' },
  cobalt: { dark: 'bastion-cobalt', light: 'bastion-cobalt-light' },
};

/** The registered theme (the `data-theme` value) for a palette's dark or light side. */
export function themeFor(palette: Palette, appearance: Appearance): string {
  return THEME_FOR[palette][appearance];
}

// Liquid (2026-11-06, direct request: a separate theme so Aura stays as it is) is Aura's two themes in a thicker, lit
// glass: a material over the themes (theme/material.liquid.css), so it is a root attribute beside data-theme.
export type Material = 'liquid';

/** The `data-material` value a palette carries, or null for the plain themes. */
export function materialFor(palette: Palette): Material | null {
  return palette === 'liquid' ? 'liquid' : null;
}

export function isPalette(value: unknown): value is Palette {
  return typeof value === 'string' && (PALETTES as readonly string[]).includes(value);
}

/** The query parameter: `?theme=light` or `?theme=dark`. */
export const APPEARANCE_QUERY_PARAM = 'theme';

/** The message a host page posts into the frame: `{ type: 'bastion:appearance', appearance: 'light' }`. */
export const APPEARANCE_MESSAGE_TYPE = 'bastion:appearance';

export function isAppearance(value: unknown): value is Appearance {
  return typeof value === 'string' && (APPEARANCES as readonly string[]).includes(value);
}

/** The appearance a URL query string asks for, if any (anything else is ignored). */
export function appearanceFromSearch(search: string): Appearance | null {
  const value = new URLSearchParams(search).get(APPEARANCE_QUERY_PARAM);
  return isAppearance(value) ? value : null;
}

/** The appearance a posted message asks for, if it is one of ours. */
export function appearanceFromMessage(data: unknown): Appearance | null {
  if (typeof data !== 'object' || data === null) return null;
  const message = data as { type?: unknown; appearance?: unknown };
  return message.type === APPEARANCE_MESSAGE_TYPE && isAppearance(message.appearance) ? message.appearance : null;
}
