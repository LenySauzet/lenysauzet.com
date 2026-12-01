'use client';

import { ArrowUp02Icon, Cancel01Icon, StopIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { blurred, sharp } from '@/lib/motion';
import { cn } from '@/lib/utils';

import { SNAPPY } from '../motion';
import { glassButton, SHIMMER_TEXT } from '../styles';
import { Waveform } from './Waveform';

interface RecordingProps {
  analyser: AnalyserNode | null;
  transcribing: boolean;
  onCancel: () => void;
  onInsert: () => void;
  onSend: () => void;
  className?: string;
}

const ROUND = cn(
  'grid size-8 shrink-0 place-items-center rounded-full aria-disabled:cursor-default aria-disabled:opacity-40',
  glassButton
);

export function Recording({ analyser, transcribing, onCancel, onInsert, onSend, className }: RecordingProps) {
  const t = useTranslations('Ask.dictation');
  const [announced, setAnnounced] = useState('');

  useEffect(() => {
    const speaking = window.setTimeout(() => setAnnounced(t(transcribing ? 'transcribing' : 'listening')));
    return () => window.clearTimeout(speaking);
  }, [transcribing, t]);

  return (
    <motion.div
      className={cn('flex h-11 items-center gap-2 px-1.5', className)}
      initial={blurred(6)}
      animate={sharp}
      exit={{ ...blurred(6), transition: { duration: 0.15 } }}
      transition={{ ...SNAPPY, filter: { duration: 0.25 } }}
    >
      <button type="button" aria-label={t('cancel')} title={t('cancel')} onClick={onCancel} className={ROUND}>
        <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={2} />
      </button>
      <span className="relative flex h-8 min-w-0 flex-1 items-center justify-center">
        {transcribing ? (
          <span aria-hidden className="shimmer text-sm" style={{ ...SHIMMER_TEXT, animationDuration: '1.3s' }}>
            {t('transcribing')}
          </span>
        ) : (
          <Waveform analyser={analyser} className="size-full" />
        )}
      </span>
      <button
        type="button"
        aria-label={t('insert')}
        title={t('insert')}
        autoFocus
        aria-disabled={transcribing}
        onClick={() => !transcribing && onInsert()}
        className={ROUND}
      >
        <HugeiconsIcon icon={StopIcon} size={13} strokeWidth={2} />
      </button>
      <button
        type="button"
        aria-label={t('send')}
        title={t('send')}
        aria-disabled={transcribing}
        onClick={() => !transcribing && onSend()}
        className={ROUND}
      >
        <HugeiconsIcon icon={ArrowUp02Icon} size={16} strokeWidth={2} />
      </button>
      <span role="status" className="sr-only">
        {announced}
      </span>
    </motion.div>
  );
}
