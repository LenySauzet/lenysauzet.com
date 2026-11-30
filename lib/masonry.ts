export interface Tile<T> {
  item: T;
  height: number;
}

interface Showcased {
  year: string;
  featured?: boolean;
}

export const showcase = <T extends Showcased>(items: T[]) =>
  items.toSorted((a, b) => Number(!!b.featured) - Number(!!a.featured) || Number(b.year) - Number(a.year));

export function distribute<T>(tiles: Tile<T>[], columns: number): T[][] {
  const lanes = Array.from({ length: columns }, () => ({ height: 0, items: [] as T[] }));

  for (const tile of tiles) {
    const shortest = lanes.reduce((low, lane) => (lane.height < low.height ? lane : low));
    shortest.items.push(tile.item);
    shortest.height += tile.height;
  }

  return lanes.map((lane) => lane.items);
}

export const WORK_ID = 'work';

export type Lane = 'first' | 'last';

export const laneOf = (index: number, count: number): Lane | undefined => {
  if (index === 0) return 'first';
  if (index === count - 1) return 'last';
  return undefined;
};
