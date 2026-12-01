import { bindPunctuation } from '../typography';

const normal = (text: string) => text.trim().toLocaleLowerCase();

export function distinct(items: string[], max: number, taken: string[] = []) {
  const seen = new Set(taken.map(normal));
  return items
    .map((item) => bindPunctuation(item.trim()))
    .filter((item) => {
      const key = normal(item);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, max);
}
