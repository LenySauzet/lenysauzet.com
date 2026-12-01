'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { Streamdown } from 'streamdown';

import { actionOf, choicesOf, followUpsOf, remediesOf, textOf } from '@/lib/ask/conversation';
import type { Failure, Message } from '@/lib/ask/protocol';
import { blurred, EASE_SNAP, sharp } from '@/lib/motion';
import { cn } from '@/lib/utils';

import { Actions } from './Actions';
import { MARKDOWN } from './markdown';
import { Offer } from './Offer';
import { Remedies } from './Remedies';
import { Suggestions } from './Suggestions';
import { Thought } from './Thought';

const EXTRAS = { initial: { ...blurred(8), y: 4 }, animate: { ...sharp, y: 0 } };

interface AnswerProps {
  message?: Message;
  done: boolean;
  failure?: Failure;
  stopped?: boolean;
  onRetry?: () => void;
  onAsk?: (question: string) => void;
  onDisclose?: () => void;
}

export function Answer({ message, done, failure, stopped, onRetry, onAsk, onDisclose }: AnswerProps) {
  const t = useTranslations('Ask');
  const still = useReducedMotion();
  const text = message ? textOf(message) : '';
  const choices = message ? choicesOf(message) : [];
  const followUps = message ? followUpsOf(message) : [];
  const asking = choices.length > 0;
  const suggestions = asking ? choices : followUps;

  return (
    <div className="flex min-w-0 flex-col pt-0.5">
      {message && <Thought message={message} onToggle={onDisclose} className="pb-2" />}
      {text && (
        <Streamdown
          mode={done ? 'static' : 'streaming'}
          components={MARKDOWN}
          animated={still ? false : { animation: 'blurIn', sep: 'word', duration: 400 }}
          isAnimating={!done}
          controls={false}
          linkSafety={{ enabled: false }}
        >
          {text}
        </Streamdown>
      )}
      <AnimatePresence>
        {failure || stopped ? (
          <motion.div
            key="failed"
            {...EXTRAS}
            transition={{ duration: 0.4, ease: EASE_SNAP }}
            className={cn('flex flex-col items-start gap-2.5', text && 'pt-3')}
          >
            <p className="text-sm leading-relaxed text-subtle-foreground">
              {failure ? t(`errors.${failure}`) : t('stopped')}
            </p>
            <Remedies {...(failure ? remediesOf(failure) : { retry: true, contact: false })} onRetry={onRetry} />
          </motion.div>
        ) : (
          done &&
          message &&
          text && (
            <motion.div
              key="extras"
              {...EXTRAS}
              transition={{ duration: 0.4, delay: 0.08, ease: EASE_SNAP }}
              className="flex flex-col items-start gap-2.5 pt-3"
            >
              <Offer action={actionOf(message)} />
              {!asking && <Actions text={text} onRegenerate={onRetry} />}
              <AnimatePresence>
                {onAsk && suggestions.length > 0 && (
                  <Suggestions
                    key="suggestions"
                    label={t(asking ? 'choices' : 'followUps')}
                    suggestions={suggestions}
                    onAsk={onAsk}
                    className={cn(!asking && 'pt-1')}
                  />
                )}
              </AnimatePresence>
            </motion.div>
          )
        )}
      </AnimatePresence>
    </div>
  );
}
