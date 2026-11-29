'use client';

import { ArrowRight01Icon, File01Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { AnimatePresence, motion, type Variants } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { focusRing } from '@/components/shared/styles';
import { isExternal, labelOf, sourcesOf, type Message } from '@/lib/ask/conversation';
import { blurred, EASE_SNAP, sharp } from '@/lib/motion';
import { cn } from '@/lib/utils';

const LABEL = 'text-xs leading-5 text-subtle-foreground';

const UNVEIL = { duration: 0.35, ease: EASE_SNAP };

const LIST: Variants = {
  open: {
    height: 'auto',
    maskImage: 'linear-gradient(to bottom, #000 100%, transparent 160%)',
    transition: { ...UNVEIL, staggerChildren: 0.05, delayChildren: 0.03 },
  },
  closed: {
    height: 0,
    maskImage: 'linear-gradient(to bottom, #000 -60%, transparent 0%)',
    transition: { ...UNVEIL, staggerChildren: 0.04, staggerDirection: -1 },
  },
};

const ITEM: Variants = {
  open: { ...sharp, y: 0 },
  closed: { ...blurred(4), y: 6 },
};

export function Thought({ message, className }: { message: Message; className?: string }) {
  const t = useTranslations('Ask');
  const [open, setOpen] = useState(false);
  const thought = message.metadata?.thought;
  if (thought === undefined) return null;

  const sources = sourcesOf(message);
  const seconds = Math.max(1, Math.round(thought / 1000));
  if (!sources.length) return <p className={cn(LABEL, className)}>{t('thought', { seconds })}</p>;

  return (
    <div className={cn('flex flex-col items-start', className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          LABEL,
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
            className="flex flex-col items-start overflow-hidden"
          >
            {sources.map((source) => (
              <motion.li
                key={source.sourceId}
                variants={ITEM}
                transition={{ duration: 0.3, ease: EASE_SNAP }}
                className="pt-1"
              >
                <a
                  href={source.url}
                  {...(isExternal(source) && { target: '_blank', rel: 'noopener noreferrer' })}
                  className={cn(
                    LABEL,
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
