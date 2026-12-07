import { describe, expect, it } from 'vitest';

import { roomBelow } from './room';

const page = { top: 0, height: 695, scale: 1 };

describe('roomBelow', () => {
  it('leaves the list what the screen shows under its top, less a margin', () => {
    expect(roomBelow(200, page)).toBe(479);
  });

  it('stops the list above a keyboard that covers the bottom of the page', () => {
    expect(roomBelow(200, { ...page, height: 380 })).toBe(164);
  });

  it('counts a visual viewport scrolled down the page', () => {
    expect(roomBelow(200, { top: 100, height: 380, scale: 1 })).toBe(264);
  });

  it('never shrinks the list below a few rows', () => {
    expect(roomBelow(500, { ...page, height: 380 })).toBe(120);
  });

  it('caps nothing under a pinch zoom', () => {
    expect(roomBelow(200, { ...page, scale: 2 })).toBeNull();
  });
});
