'use client';

import { ArrowRight01Icon, File01Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { AnimatePresence, motion, type Variants } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { focusRing } from '@/components/shared/styles';
import { isExternal, labelOf, sourcesOf } from '@/lib/ask/conversation';
import type { Message } from '@/lib/ask/protocol';
import { blurred, EASE_OUT_CUBIC, EASE_SNAP, sharp } from '@/lib/motion';
import { cn } from '@/lib/utils';

const QUIET = 'text-xs leading-5 text-subtle-foreground';

const STAGGER = 0.05;

const LIST: Variants = {
  open: {
    height: 'auto',
    transition: { duration: 0.35, ease: EASE_SNAP, staggerChildren: STAGGER, delayChildren: 0.03 },
  },
  closed: {
    height: 0,
    transition: {
      height: { duration: 0.35, ease: EASE_OUT_CUBIC },
      staggerChildren: STAGGER / 2,
      staggerDirection: -1,
    },
  },
};

const ITEM: Variants = {
  open: { ...sharp, y: 0, transition: { duration: 0.3, ease: EASE_SNAP } },
  closed: { ...blurred(4), y: 6, transition: { duration: 0.3, ease: EASE_SNAP } },
};

interface ThoughtProps {
  message: Message;
  onToggle?: () => void;
  className?: string;
}

export function Thought({ message, onToggle, className }: ThoughtProps) {
  const t = useTranslations('Ask');
  const [open, setOpen] = useState(false);
  const thought = message.metadata?.thought;
  if (thought === undefined) return null;

  const sources = sourcesOf(message);
  const seconds = Math.max(1, Math.round(thought / 1000));
  if (!sources.length) return <p className={cn(QUIET, className)}>{t('thought', { seconds })}</p>;

  return (
    <div className={cn('flex flex-col items-start', className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          onToggle?.();
          setOpen((current) => !current);
        }}
        className={cn(
          QUIET,
          '-ml-1 flex cursor-pointer items-center gap-1 rounded-sm px-1 transition-colors duration-200 hover:text-foreground',
          focusRing
        )}
      >
        {t('sources', { count: sources.length, seconds })}
        <HugeiconsIcon
          icon={ArrowRight01Icon}
          size={12}
          strokeWidth={2}
          className={cn('transition-transform duration-200', open && 'rotate-90')}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            variants={LIST}
            initial="closed"
            animate="open"
            exit="closed"
            className="-mx-2 flex flex-col items-start overflow-hidden px-2"
          >
            {sources.map((source) => (
              <motion.li
                key={source.sourceId}
                variants={ITEM}
                className="pt-1"
              >
                <a
                  href={source.url}
                  {...(isExternal(source) && { target: '_blank', rel: 'noopener noreferrer' })}
                  className={cn(
                    QUIET,
                    '-ml-1 inline-flex items-center gap-1.5 rounded-sm px-1 transition-colors duration-200 hover:text-foreground',
                    focusRing
                  )}
                >
                  <HugeiconsIcon icon={File01Icon} size={12} strokeWidth={2} />
                  {labelOf(source)}
                </a>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
