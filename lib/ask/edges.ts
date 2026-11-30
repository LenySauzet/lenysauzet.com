export interface Edges {
  start: number;
  end: number;
}

export const edgesOf = (
  { scrollLeft, scrollWidth, clientWidth }: Pick<Element, 'scrollLeft' | 'scrollWidth' | 'clientWidth'>,
  fade: number
): Edges => ({
  start: Math.min(fade, Math.max(0, scrollLeft)),
  end: Math.min(fade, Math.max(0, scrollWidth - clientWidth - scrollLeft)),
});

export const reachesFade = (
  { left, right }: { left: number; right: number },
  width: number,
  { start, end }: Edges,
  inset: number
) => (start > 0 && left < Math.min(inset, start) + start) || (end > 0 && right > width - Math.min(inset, end) - end);
