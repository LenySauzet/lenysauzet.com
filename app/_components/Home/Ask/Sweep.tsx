'use client';

import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion } from 'motion/react';
import { useEffect } from 'react';

import { cn } from '@/lib/utils';

import { RING } from './styles';

const DURATION = 1.4;
const BAND = 20;

export function Sweep({ className }: { className?: string }) {
  const still = useReducedMotion();
  const at = useMotionValue(-BAND);
  const background = useMotionTemplate`linear-gradient(to top right, transparent calc(${at}% - ${BAND}%), oklch(from var(--primary) l c h / 0.9) ${at}%, transparent calc(${at}% + ${BAND}%))`;

  useEffect(() => {
    if (still) return;
    const run = animate(at, 100 + BAND, { duration: DURATION, ease: [0.4, 0, 0.2, 1] });
    return () => run.stop();
  }, [still, at]);

  if (still) return null;
  return (
    <motion.span
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 rounded-[inherit] p-[1.5px]', className)}
      style={{ ...RING, background }}
    />
  );
}
