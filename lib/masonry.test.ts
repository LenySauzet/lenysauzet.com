import { describe, expect, it } from 'vitest';

import { distribute, laneOf, showcase } from './masonry';

const tiles = (...heights: number[]) => heights.map((height, item) => ({ item, height }));

describe('distribute', () => {
  it('fills the shortest column next, the leftmost on a tie', () => {
    expect(distribute(tiles(1, 1, 1, 1), 3)).toEqual([[0, 3], [1], [2]]);
  });

  it('lets a short column catch up under a tall one', () => {
    expect(distribute(tiles(3, 1, 1, 1), 2)).toEqual([[0], [1, 2, 3]]);
  });

  it('keeps the order inside each column', () => {
    expect(distribute(tiles(1, 2, 1, 2, 1), 2)).toEqual([
      [0, 2, 3],
      [1, 4],
    ]);
  });

  it('gives a single column everything, in order', () => {
    expect(distribute(tiles(2, 1, 3), 1)).toEqual([[0, 1, 2]]);
  });

  it('leaves the extra columns empty when there are fewer tiles', () => {
    expect(distribute(tiles(1), 3)).toEqual([[0], [], []]);
  });
});

describe('laneOf', () => {
  it('names the outer lanes, and a single lane first', () => {
    expect([0, 1, 2].map((index) => laneOf(index, 3))).toEqual(['first', undefined, 'last']);
    expect(laneOf(0, 1)).toBe('first');
  });
});

describe('showcase', () => {
  it('puts the featured first in their own order, then the rest newest first, a year keeping its order', () => {
    const items = [
      { name: 'old', year: '2023' },
      { name: 'blog', year: '2025', featured: true },
      { name: 'new', year: '2026' },
      { name: 'cover', year: '2024', featured: true },
      { name: 'also new', year: '2026' },
    ];

    expect(showcase(items).map(({ name }) => name)).toEqual(['blog', 'cover', 'new', 'also new', 'old']);
  });
});
