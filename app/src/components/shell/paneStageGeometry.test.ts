import { describe, expect, it } from 'vitest';
import { chromeSinkTransform, containerClipKeyframes, parseDurationMs, resolvedCornerRadius, type StageBox } from './paneStageGeometry';

const box = (left: number, top: number, width: number, height: number): StageBox => ({
  left, top, right: left + width, bottom: top + height, width, height,
});

describe('paneStageGeometry', () => {
  const frame = box(0, 0, 400, 880);

  it('parses both unminified ms and production-minified s duration tokens', () => {
    expect(parseDurationMs('550ms')).toBe(550);
    expect(parseDurationMs('.55s')).toBe(550);
    expect(parseDurationMs('0.32s')).toBe(320);
  });

  it('clamps pill corner tokens to half the shorter side and defaults zero corners to a pill', () => {
    expect(resolvedCornerRadius(9999, 340, 48)).toBe(24);
    expect(resolvedCornerRadius(0, 340, 48)).toBe(24);
    expect(resolvedCornerRadius(28, 350, 420)).toBe(28);
  });

  it('rounds into the display-concentric radius within lead while keeping edge motion linear across keyframes', () => {
    const banner = box(34, 756, 332, 48);
    const closeFrames = containerClipKeyframes(frame, banner, 1, 9999, 40, 0.06, 'close');
    expect(closeFrames).toEqual([
      { clipPath: 'inset(0px 0px 0px 0px round 0px)', offset: 0 },
      { clipPath: `inset(${756 * 0.06}px ${34 * 0.06}px ${76 * 0.06}px ${34 * 0.06}px round 40px)`, offset: 0.06 },
      { clipPath: 'inset(756px 34px 76px 34px round 24px)', offset: 1 },
    ]);

    const openFrames = containerClipKeyframes(frame, banner, 1, 9999, 40, 0.06, 'open');
    expect(openFrames).toEqual([
      { clipPath: 'inset(756px 34px 76px 34px round 24px)', offset: 0 },
      { clipPath: `inset(${756 * 0.06}px ${34 * 0.06}px ${76 * 0.06}px ${34 * 0.06}px round 40px)`, offset: 0.94 },
      { clipPath: 'inset(0px 0px 0px 0px round 0px)', offset: 1 },
    ]);
  });

  it('keeps bottom footer chrome inside the target card bottom edge as it sinks', () => {
    const card = box(25, 160, 350, 440);
    const footerButton = box(34, 796, 332, 56);
    const transform = chromeSinkTransform(frame, card, footerButton, 1);
    const match = /translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([-\d.]+)\)/.exec(transform);
    expect(match).not.toBeNull();
    const dy = Number(match?.[2]);
    const scale = Number(match?.[3]);
    const buttonCenterEnd = footerButton.top + footerButton.height / 2 + dy;
    const buttonBottomEnd = buttonCenterEnd + (footerButton.height / 2) * scale;
    expect(buttonBottomEnd).toBeLessThan(card.bottom);
  });
});
