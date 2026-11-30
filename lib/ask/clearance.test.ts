import { describe, expect, it } from 'vitest';

import { liftOver } from './clearance';

describe('liftOver', () => {
  it('keeps the island at rest until the bar would reach it, then holds it 12px above', () => {
    expect(liftOver(0)).toBe(0);
    expect(liftOver(12)).toBe(0);
    expect(liftOver(60)).toBe(-48);
    expect(liftOver(96)).toBe(-84);
  });
});
