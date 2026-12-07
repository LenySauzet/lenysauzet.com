import type { Visible } from '@/lib/ask/keyboard';

const ZOOMED = 1.01;
const MARGIN = 16;
const SMALLEST = 120;

export const roomBelow = (top: number, visible: Visible) =>
  visible.scale > ZOOMED ? null : Math.max(SMALLEST, Math.floor(visible.top + visible.height - top - MARGIN));
