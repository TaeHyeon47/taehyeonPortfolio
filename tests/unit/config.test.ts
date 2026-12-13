import { describe, expect, it } from 'vitest';
import { computeView, FEET_OFFSET_Y } from '../../src/game/config.ts';

describe('computeView (integer pixel scale)', () => {
  it.each([
    // viewport → scale, internal size
    [1920, 1080, 2, 960, 540],
    [2560, 1440, 3, 853, 480],
    [1280, 800, 2, 640, 400],
    [390, 844, 1, 390, 844],
    [1024, 768, 1, 1024, 768],
    [3840, 2160, 5, 768, 432],
  ])('%i×%i → ×%i (%i×%i)', (vw, vh, scale, width, height) => {
    expect(computeView(vw, vh)).toEqual({ scale, width, height });
  });

  it('never returns a zero size', () => {
    expect(computeView(0, 0)).toEqual({ scale: 1, width: 1, height: 1 });
  });
});

describe('player body', () => {
  it('feet body centre sits 24px below the sprite centre in a 64px frame', () => {
    expect(FEET_OFFSET_Y).toBe(24);
  });
});
