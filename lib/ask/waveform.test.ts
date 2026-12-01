import { describe, expect, it } from 'vitest';

import { levelOf } from './waveform';

describe('levelOf', () => {
  it('reads silence as zero, a loud signal as one, and a quiet one in between', () => {
    expect(levelOf(new Uint8Array(64).fill(128))).toBe(0);
    expect(levelOf(new Uint8Array(64).map((_, index) => (index % 2 ? 255 : 0)))).toBe(1);
    const quiet = levelOf(new Uint8Array(64).map((_, index) => (index % 2 ? 136 : 120)));
    expect(quiet).toBeGreaterThan(0);
    expect(quiet).toBeLessThan(1);
    expect(levelOf(new Uint8Array())).toBe(0);
  });
});
