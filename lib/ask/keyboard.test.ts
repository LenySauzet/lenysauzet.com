import { describe, expect, it } from 'vitest';

import { liftAbove, logRoom } from './keyboard';

const page = { top: 0, height: 760, scale: 1 };
const keyboard = { top: 0, height: 420, scale: 1 };

describe('liftAbove', () => {
  it('leaves the bar where it is while nothing covers the page', () => {
    expect(liftAbove(760, page)).toBe(0);
  });

  it('raises the bar by what the keyboard covers', () => {
    expect(liftAbove(760, keyboard)).toBe(340);
  });

  it('counts the visible area from where Safari scrolled it to', () => {
    expect(liftAbove(760, { ...keyboard, top: 120 })).toBe(220);
  });

  it('never lowers the bar when the visible area is taller than the page box', () => {
    expect(liftAbove(700, page)).toBe(0);
  });

  it('stays still under a pinch zoom, which shrinks the visible area too', () => {
    expect(liftAbove(760, { ...keyboard, scale: 2 })).toBe(0);
  });
});

describe('logRoom', () => {
  it('lets the log grow by the room left above the panel, below the status bar', () => {
    expect(logRoom(200, 300, page)).toBe(436);
  });

  it('holds the log at its height once the panel reaches the status bar', () => {
    expect(logRoom(240, 64, keyboard)).toBe(240);
  });

  it('shrinks the log when the keyboard pushes the panel past the top', () => {
    expect(logRoom(400, -100, keyboard)).toBe(236);
  });

  it('measures from the top of the visible area, not of the page', () => {
    expect(logRoom(240, 184, { ...keyboard, top: 120 })).toBe(240);
  });

  it('keeps a few lines of conversation however little room is left', () => {
    expect(logRoom(300, -400, keyboard)).toBe(96);
  });

  it('leaves the log alone under a pinch zoom, where the visible area pans over the page', () => {
    expect(logRoom(240, 300, { top: 400, height: 380, scale: 2 })).toBeNull();
  });
});
