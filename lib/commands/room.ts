import { zoomed, type Visible } from '@/lib/visual-viewport';

const MARGIN = 16;
const SMALLEST = 120;

export const roomBelow = (top: number, visible: Visible) =>
  zoomed(visible) ? null : Math.max(SMALLEST, Math.floor(visible.top + visible.height - top - MARGIN));
