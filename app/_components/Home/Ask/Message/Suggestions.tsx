'use client';

import { ArrowMoveDownRightIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { motion } from 'motion/react';

import { focusRing } from '@/components/shared/styles';
import { blurred, EASE_SNAP, sharp } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface SuggestionsProps {
  label: string;
  suggestions: string[];
  onAsk: (suggestion: string) => void;
  className?: string;
}

export function Suggestions({ label, suggestions, onAsk, className }: SuggestionsProps) {
  return (
    <motion.ul
      aria-label={label}
      exit={{ ...blurred(6), transition: { duration: 0.2 } }}
      className={cn('-ml-1.5 flex flex-col items-start', className)}
    >
      {suggestions.map((suggestion, index) => (
        <motion.li
          key={suggestion}
          initial={{ ...blurred(6), y: 4 }}
          animate={{ ...sharp, y: 0 }}
          transition={{ duration: 0.35, delay: index * 0.06, ease: EASE_SNAP }}
        >
          <button
            type="button"
            onClick={() => onAsk(suggestion)}
            className={cn(
              'group flex cursor-pointer items-start gap-2 rounded-sm px-1.5 py-1 text-left text-sm leading-5 text-subtle-foreground transition-colors duration-200 hover:text-foreground',
              focusRing
            )}
          >
            <HugeiconsIcon
              icon={ArrowMoveDownRightIcon}
              size={14}
              strokeWidth={1.75}
              className="mt-[3px] shrink-0 opacity-60 transition-[translate,opacity] duration-200 group-hover:translate-x-0.5 group-hover:opacity-100 motion-reduce:group-hover:translate-x-0"
            />
            {suggestion}
          </button>
        </motion.li>
      ))}
    </motion.ul>
  );
}
