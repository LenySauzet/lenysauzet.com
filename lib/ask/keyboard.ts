const ZOOMED = 1.01;
const STATUS_BAR_ROOM = 64;
const SMALLEST_LOG = 96;

export interface Visible {
  top: number;
  height: number;
  scale: number;
}

export const liftAbove = (layoutBottom: number, visible: Visible) =>
  visible.scale > ZOOMED ? 0 : Math.max(0, Math.round(layoutBottom - (visible.top + visible.height)));

export const logRoom = (logHeight: number, frameTop: number, visible: Visible) =>
  visible.scale > ZOOMED
    ? null
    : Math.max(SMALLEST_LOG, Math.floor(logHeight + frameTop - visible.top - STATUS_BAR_ROOM));
