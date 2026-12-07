import { zoomed, type Visible } from '@/lib/visual-viewport';

const KEYBOARD = 150;
const STATUS_BAR_ROOM = 64;
const PANEL_CHROME = 116;
const SMALLEST_LOG = 96;
const ROOM_STEP = 24;

export const liftAbove = (layoutBottom: number, visible: Visible, typing: boolean) => {
  if (!typing || zoomed(visible)) return 0;
  const hidden = Math.round(layoutBottom - (visible.top + visible.height));
  return hidden >= KEYBOARD ? hidden : 0;
};

export const logRoom = (visible: Visible) =>
  zoomed(visible) ? null : Math.max(SMALLEST_LOG, Math.floor(visible.height - STATUS_BAR_ROOM - PANEL_CHROME));

export const roomChange = (previous: number | null, next: number | null) => {
  const changed = previous === null || next === null ? previous !== next : Math.abs(next - previous) >= ROOM_STEP;
  return { changed, growing: changed && previous !== null && (next === null || next > previous) };
};
