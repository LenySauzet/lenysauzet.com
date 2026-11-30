'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { memo, type Ref } from 'react';

import type { Failure, Message, Step } from '@/lib/ask/protocol';
import { blurred, EASE_SNAP, sharp } from '@/lib/motion';
import { cn } from '@/lib/utils';

import { Letters } from '../Letters';
import { MORPH, REVEAL } from '../motion';
import { Orb } from '../Orb';
import { SHIMMER_TEXT } from '../styles';
import { Answer } from './Answer';

export type Activity = 'thinking' | 'reading' | 'writing' | 'idle';

const ORB: Record<Activity, { count: 1 | 2 | 4; spin: number; scale: number; x: number }> = {
  thinking: { count: 2, spin: 0.55, scale: 1, x: 12 },
  reading: { count: 4, spin: 0.8, scale: 1, x: 12 },
  writing: { count: 1, spin: 0.35, scale: 0.8, x: 0 },
  idle: { count: 1, spin: 0, scale: 0.75, x: 0 },
};

const LABEL_SWAP = {
  initial: { opacity: 0, filter: 'blur(6px)', x: 6 },
  animate: { opacity: 1, filter: 'blur(0px)', x: 0, transitionEnd: { filter: 'none' } },
  exit: { opacity: 0, filter: 'blur(6px)', x: -6, transition: { duration: 0.2 } },
  transition: { duration: 0.35, ease: EASE_SNAP },
};

interface AssistantMessageProps {
  message?: Message;
  activity: Activity;
  step?: Step;
  done: boolean;
  failure?: Failure;
  stopped?: boolean;
  onRetry?: () => void;
  onAsk?: (question: string) => void;
  onDisclose?: () => void;
  avatarRef?: Ref<HTMLSpanElement>;
  className?: string;
}

export const AssistantMessage = memo(function AssistantMessage({
  message,
  activity,
  step,
  done,
  failure,
  stopped,
  onRetry,
  onAsk,
  onDisclose,
  avatarRef,
  className,
}: AssistantMessageProps) {
  const t = useTranslations('Ask');
  const orb = ORB[activity];
  const thinking = activity === 'thinking' || activity === 'reading';
  const label = t(step ? `steps.${step}` : 'thinking');

  return (
    <div className={cn('flex items-start gap-3', className)}>
      <span ref={avatarRef} className="relative -mt-2.5 -ml-1 size-11 shrink-0">
        <motion.span
          className="absolute top-1/2 left-1/2 -translate-1/2"
          initial={{ scale: 0.4, x: 12, ...blurred(8) }}
          animate={{ scale: orb.scale, x: orb.x, ...sharp }}
          transition={{ ...MORPH, opacity: REVEAL, filter: { duration: 0.45 } }}
        >
          <Orb count={orb.count} spin={orb.spin} size={64} />
        </motion.span>
      </span>
      <AnimatePresence mode="wait" initial={false}>
        {thinking ? (
          <motion.span
            key="thinking"
            className="relative pt-1 pl-7 text-sm"
            exit={{ opacity: 0, filter: 'blur(6px)', x: -4, transition: { duration: 0.2 } }}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={label}
                className="shimmer inline-block"
                style={{ ...SHIMMER_TEXT, animationDuration: '1.3s', animationDelay: '0.3s' }}
                {...LABEL_SWAP}
              >
                <Letters text={label} delay={0.1} stagger={0.02} />
              </motion.span>
            </AnimatePresence>
          </motion.span>
        ) : (
          <Answer
            key="answer"
            message={message}
            done={done}
            failure={failure}
            stopped={stopped}
            onRetry={onRetry}
            onAsk={onAsk}
            onDisclose={onDisclose}
          />
        )}
      </AnimatePresence>
    </div>
  );
});
