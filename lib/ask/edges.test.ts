import { describe, expect, it } from 'vitest';

import { edgesOf } from './edges';

describe('edgesOf', () => {
  it('grows each fade with what lies beyond its edge, up to the full fade', () => {
    expect(edgesOf({ scrollLeft: 0, scrollWidth: 300, clientWidth: 300 }, 40)).toEqual({ start: 0, end: 0 });
    expect(edgesOf({ scrollLeft: 0, scrollWidth: 500, clientWidth: 300 }, 40)).toEqual({ start: 0, end: 40 });
    expect(edgesOf({ scrollLeft: 10, scrollWidth: 500, clientWidth: 300 }, 40)).toEqual({ start: 10, end: 40 });
    expect(edgesOf({ scrollLeft: 100, scrollWidth: 500, clientWidth: 300 }, 40)).toEqual({ start: 40, end: 40 });
    expect(edgesOf({ scrollLeft: 185, scrollWidth: 500, clientWidth: 300 }, 40)).toEqual({ start: 40, end: 15 });
    expect(edgesOf({ scrollLeft: 200, scrollWidth: 500, clientWidth: 300 }, 40)).toEqual({ start: 40, end: 0 });
  });

  it('ignores the overscroll of a rubber-band edge', () => {
    expect(edgesOf({ scrollLeft: -20, scrollWidth: 500, clientWidth: 300 }, 40)).toEqual({ start: 0, end: 40 });
    expect(edgesOf({ scrollLeft: 230, scrollWidth: 500, clientWidth: 300 }, 40)).toEqual({ start: 40, end: 0 });
  });
});
