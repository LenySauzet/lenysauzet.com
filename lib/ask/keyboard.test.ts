import { describe, expect, it } from 'vitest';

import { liftAbove, logRoom } from './keyboard';

const page = { top: 0, height: 760, scale: 1 };
const keyboard = { top: 0, height: 420, scale: 1 };

describe('liftAbove', () => {
  it('leaves the bar where it is while nothing covers the page', () => {
    expect(liftAbove(760, page, true)).toBe(0);
  });

  it('raises the bar by what the keyboard covers', () => {
    expect(liftAbove(760, keyboard, true)).toBe(340);
  });

  it('counts the visible area from where Safari scrolled it to', () => {
    expect(liftAbove(760, { ...keyboard, top: 120 }, true)).toBe(220);
  });

  it('only lifts while the visitor types: no keyboard can be up otherwise', () => {
    expect(liftAbove(760, keyboard, false)).toBe(0);
  });

  it('ignores a gap the size of a toolbar showing or hiding', () => {
    expect(liftAbove(760, { ...page, height: 660 }, true)).toBe(0);
  });

  it('never lowers the bar when the visible area is taller than the page box', () => {
    expect(liftAbove(700, page, true)).toBe(0);
  });

  it('stays still under a pinch zoom, which shrinks the visible area too', () => {
    expect(liftAbove(760, { ...keyboard, scale: 2 }, true)).toBe(0);
  });
});

describe('logRoom', () => {
  it('gives the log what the visible area leaves once the panel chrome and the status bar are in', () => {
    expect(logRoom(150, 16, keyboard)).toBe(190);
  });

  it('grows with the visible area', () => {
    expect(logRoom(150, 16, page)).toBe(530);
  });

  it('keeps a few lines of conversation however little room is left', () => {
    expect(logRoom(150, 16, { ...keyboard, height: 200 })).toBe(96);
  });

  it('leaves the log alone under a pinch zoom, where the visible area pans over the page', () => {
    expect(logRoom(150, 16, { top: 400, height: 380, scale: 2 })).toBeNull();
  });
});
