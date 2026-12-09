'use client';

import { Briefcase01Icon, Calendar03Icon, Layers01Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useLayoutEffect, useRef, type CSSProperties } from 'react';

import { focusRing } from '@/components/shared/styles';
import { edgesOf, reachesFade } from '@/lib/ask/edges';
import { cn } from '@/lib/utils';

import { Letters } from '../Letters';
import { MORPH } from '../motion';

const TOPICS = [
  { key: 'role', icon: Briefcase01Icon },
  { key: 'availability', icon: Calendar03Icon },
  { key: 'built', icon: Layers01Icon },
] as const;

const STAGGER = 0.05;
const FADE = 28;
const EDGE = 4;

const ramp = (side: 'start' | 'end') => {
  const edge = `var(--edge-${side}, 0px)`;
  const fade = `var(--fade-${side}, 0px)`;
  const at = (share: number) =>
    side === 'start' ? `calc(${edge} + ${fade} * ${share})` : `calc(100% - ${edge} - ${fade} * ${share})`;
  return [`transparent ${at(0)}`, `rgb(0 0 0 / 0.12) ${at(0.4)}`, `rgb(0 0 0 / 0.5) ${at(0.7)}`, `black ${at(1)}`];
};

const MASK = `linear-gradient(to right, ${[...ramp('start'), ...ramp('end').reverse()].join(', ')}) var(--mask-x, 0px) 0 / var(--row-width, 100%) 100% no-repeat`;

const BACKDROP: CSSProperties = {
  backdropFilter: 'blur(var(--glass-blur)) saturate(150%)',
  WebkitBackdropFilter: 'blur(var(--glass-blur)) saturate(150%)',
};

export function Topics({ onPick, className }: { onPick: (question: string) => void; className?: string }) {
  const t = useTranslations('Ask.topics');
  const row = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = row.current;
    if (!element) return;
    const measure = () => {
      const edges = edgesOf(element, FADE);
      const { start, end } = edges;
      element.style.setProperty('--fade-start', `${start}px`);
      element.style.setProperty('--fade-end', `${end}px`);
      element.style.setProperty('--edge-start', `${Math.min(EDGE, start)}px`);
      element.style.setProperty('--edge-end', `${Math.min(EDGE, end)}px`);
      element.style.setProperty('--row-width', `${element.clientWidth}px`);
      for (const pill of element.children) {
        if (!(pill instanceof HTMLElement)) continue;
        const left = pill.offsetLeft - element.scrollLeft;
        pill.style.setProperty('--mask-x', `${-left}px`);
        const blur = pill.firstElementChild;
        if (!(blur instanceof HTMLElement)) continue;
        const faded = reachesFade({ left, right: left + pill.offsetWidth }, element.clientWidth, edges, EDGE);
        blur.style.mask = faded ? MASK : '';
      }
    };
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(element);
    for (const child of element.children) resized.observe(child);
    element.addEventListener('scroll', measure, { passive: true });
    return () => {
      resized.disconnect();
      element.removeEventListener('scroll', measure);
    };
  }, []);

  return (
    <div
      ref={row}
      className={cn(
        'relative -m-1 flex touch-pan-x touch-pinch-zoom justify-center-safe gap-1.5 overflow-x-auto overflow-y-hidden overscroll-x-contain p-1 [scrollbar-width:none]',
        className
      )}
    >
      {TOPICS.map(({ key, icon }, index) => {
        const delay = index * STAGGER;
        const label = t(key);
        return (
          <motion.button
            key={key}
            type="button"
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => onPick(label)}
            initial={{ opacity: 0, scale: 0.7, '--glass-blur': '0px' }}
            animate={{ opacity: 1, scale: 1, '--glass-blur': '16px' }}
            exit={{ opacity: 0, scale: 0.85, '--glass-blur': '0px', transition: { duration: 0.18 } }}
            transition={{ ...MORPH, delay, opacity: { duration: 0.25, delay } }}
            style={{ '--glass-blur': '16px' } as CSSProperties}
            className={cn(
              'relative h-7 shrink-0 cursor-pointer rounded-full text-xs whitespace-nowrap text-muted-foreground transition-[color,scale] duration-200 hover:scale-[1.02] hover:text-foreground active:scale-[0.98] motion-reduce:hover:scale-100 motion-reduce:active:scale-100',
              focusRing
            )}
          >
            <span aria-hidden className="absolute inset-0 rounded-[inherit]" style={BACKDROP} />
            <span
              className="relative flex h-full items-center overflow-hidden rounded-[inherit] border border-foreground/12 bg-card/85 px-2.5"
              style={{ mask: MASK }}
            >
              <motion.span
                className="flex items-center gap-1.5"
                initial={{ x: 28 }}
                animate={{ x: 0 }}
                transition={{ ...MORPH, delay }}
              >
                <HugeiconsIcon icon={icon} size={13} strokeWidth={2} />
                <Letters text={label} delay={delay + 0.05} stagger={0.018} />
              </motion.span>
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
