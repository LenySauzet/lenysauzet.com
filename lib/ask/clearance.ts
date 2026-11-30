import { motionValue } from 'motion/react';

const RESTING_BOTTOM = 24;
const ABOVE_THE_BAR = 12;

export const askClearance = motionValue(0);

export const liftOver = (clearance: number) => RESTING_BOTTOM - Math.max(RESTING_BOTTOM, clearance + ABOVE_THE_BAR);
