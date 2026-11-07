import { describe, expect, it } from 'vitest';
import { PALETTES, appearanceFromMessage, appearanceFromSearch, isPalette, materialFor, themeFor } from './appearance';

describe('appearanceFromSearch', () => {
  it('reads ?theme=light and ?theme=dark', () => {
    expect(appearanceFromSearch('?theme=light')).toBe('light');
    expect(appearanceFromSearch('?foo=1&theme=dark')).toBe('dark');
  });
  it('ignores a missing, unknown or other-themed value', () => {
    expect(appearanceFromSearch('')).toBeNull();
    expect(appearanceFromSearch('?theme=glass')).toBeNull();
    expect(appearanceFromSearch('?theme=LIGHT')).toBeNull();
  });
});

describe('appearanceFromMessage', () => {
  it('accepts only our message shape', () => {
    expect(appearanceFromMessage({ type: 'bastion:appearance', appearance: 'light' })).toBe('light');
    expect(appearanceFromMessage({ type: 'other', appearance: 'light' })).toBeNull();
    expect(appearanceFromMessage({ type: 'bastion:appearance', appearance: 'neon' })).toBeNull();
    expect(appearanceFromMessage('light')).toBeNull();
    expect(appearanceFromMessage(null)).toBeNull();
  });
});

describe('themeFor', () => {
  it('maps each palette to a registered dark and light theme', () => {
    expect(themeFor('bastion', 'dark')).toBe('bastion');
    expect(themeFor('bastion', 'light')).toBe('bastion-light');
    expect(themeFor('aura', 'dark')).toBe('bastion-aura');
    expect(themeFor('aura', 'light')).toBe('bastion-aura-light');
  });
  it('gives Pastel, a light-only theme, Aura as its dark side', () => {
    expect(themeFor('pastel', 'light')).toBe('bastion-pastel');
    expect(themeFor('pastel', 'dark')).toBe('bastion-aura');
  });
  it('gives Liquid Aura\'s themes and the liquid material; the others no material', () => {
    expect(themeFor('liquid', 'dark')).toBe('bastion-aura');
    expect(themeFor('liquid', 'light')).toBe('bastion-aura-light');
    expect(materialFor('liquid')).toBe('liquid');
    for (const palette of PALETTES.filter((p) => p !== 'liquid')) expect(materialFor(palette)).toBeNull();
  });
  it('accepts only the listed palettes', () => {
    for (const palette of PALETTES) expect(isPalette(palette)).toBe(true);
    expect(isPalette('neon')).toBe(false);
    expect(isPalette(null)).toBe(false);
  });
});
