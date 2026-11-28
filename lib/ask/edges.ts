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
