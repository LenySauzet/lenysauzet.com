export interface Visible {
  top: number;
  height: number;
  scale: number;
}

export const visibleArea = (): Visible | null => {
  const viewport = window.visualViewport;
  return viewport ? { top: viewport.offsetTop, height: viewport.height, scale: viewport.scale } : null;
};

export const zoomed = (visible: Visible) => visible.scale > 1.01;
