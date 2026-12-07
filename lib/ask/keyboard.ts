const ZOOMED = 1.01;
const KEYBOARD = 150;
const STATUS_BAR_ROOM = 64;
const SMALLEST_LOG = 96;

export interface Visible {
  top: number;
  height: number;
  scale: number;
}

export const liftAbove = (layoutBottom: number, visible: Visible, typing: boolean) => {
  if (!typing || visible.scale > ZOOMED) return 0;
  const hidden = Math.round(layoutBottom - (visible.top + visible.height));
  return hidden >= KEYBOARD ? hidden : 0;
};

export const logRoom = (chrome: number, gap: number, visible: Visible) =>
  visible.scale > ZOOMED
    ? null
    : Math.max(SMALLEST_LOG, Math.floor(visible.height - STATUS_BAR_ROOM - gap - chrome));
