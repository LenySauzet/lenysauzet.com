'use client';

import { Copy01Icon, RefreshIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { focusRing } from '@/components/shared/styles';
import { EASE_SNAP } from '@/lib/motion';
import { cn } from '@/lib/utils';

const COPIED_FOR_MS = 1600;

const ICON_ACTION = cn(
  'grid size-7 cursor-pointer place-items-center rounded-full text-subtle-foreground transition-colors hover:text-foreground',
  focusRing
);

const SWAP = {
  initial: { opacity: 0, scale: 0.5, filter: 'blur(6px)' },
  animate: { opacity: 1, scale: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } },
  exit: { opacity: 0, scale: 0.5, filter: 'blur(6px)', transition: { duration: 0.15 } },
  transition: { type: 'spring', duration: 0.4, bounce: 0.35, filter: { duration: 0.25 }, opacity: { duration: 0.2 } },
} as const;

function Check({ className }: { className?: string }) {
  const still = useReducedMotion();
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <motion.path
        d="M5 12.5 9.5 17 19 7"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: still ? 1 : 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.4, delay: 0.12, ease: EASE_SNAP }}
      />
    </svg>
  );
}

function CopyButton({ text }: { text: string }) {
  const t = useTranslations('Ask');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const reset = window.setTimeout(() => setCopied(false), COPIED_FOR_MS);
    return () => window.clearTimeout(reset);
  }, [copied]);

  const copy = () =>
    navigator.clipboard?.writeText(text).then(
      () => setCopied(true),
      () => setCopied(false)
    );

  return (
    <button
      type="button"
      aria-label={t('copy')}
      title={copied ? t('copied') : t('copy')}
      onClick={copy}
      className={ICON_ACTION}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={copied ? 'copied' : 'copy'} className="grid place-items-center" {...SWAP}>
          {copied ? (
            <Check className="size-[15px] text-foreground" />
          ) : (
            <HugeiconsIcon icon={Copy01Icon} size={15} strokeWidth={1.8} />
          )}
        </motion.span>
      </AnimatePresence>
      <span aria-live="polite" className="sr-only">
        {copied ? t('copied') : ''}
      </span>
    </button>
  );
}

interface ActionsProps {
  text: string;
  onRegenerate?: () => void;
  className?: string;
}

export function Actions({ text, onRegenerate, className }: ActionsProps) {
  const t = useTranslations('Ask');

  return (
    <div className={cn('-ml-1.5 flex items-center gap-1', className)}>
      <CopyButton text={text} />
      {onRegenerate && (
        <button
          type="button"
          aria-label={t('regenerate')}
          title={t('regenerate')}
          onClick={onRegenerate}
          className={ICON_ACTION}
        >
          <HugeiconsIcon icon={RefreshIcon} size={15} strokeWidth={1.8} />
        </button>
      )}
    </div>
  );
}
