'use client';

import { ArrowUp02Icon, Loading03Icon, Mic02Icon, MicOff01Icon, StopIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEventHandler,
  type PointerEventHandler,
  type RefObject,
  type SubmitEvent,
} from 'react';

import { focusRing } from '@/components/shared/styles';
import { announce } from '@/hooks/use-island-store';
import { EASE_SNAP } from '@/lib/motion';
import { cn } from '@/lib/utils';

import { RESTING_OPACITY, Spelled, WrittenTwice } from '../Letters';
import { SNAPPY } from '../motion';
import { BAR, glassButton } from '../styles';
import { Recording } from './Recording';
import { useDictation } from './use-dictation';

const FIELD_MAX = 200;
const ACTIONS_ROOM = 84;
const ACTIONS_ROW = 44;
const INSET = 20;
const EDGE = 0.5;
const STACKED_RADIUS = 20;
const FIELD_TOP = 12;
const FADE = 8;
const COMPOSING = 229;
const FIELD = { duration: 0.28, ease: EASE_SNAP } as const;

const STACKED_FIELD = {
  paddingBottom: ACTIONS_ROW,
  maskImage: `linear-gradient(to bottom, transparent, #000 ${FIELD_TOP}px, #000 calc(100% - ${ACTIONS_ROW}px), transparent calc(100% - ${ACTIONS_ROW - FADE}px))`,
};

interface ComposerProps {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  draft: string;
  onDraft: (draft: string) => void;
  onSend: (text: string) => void;
  onStop: () => void;
  busy: boolean;
  lit: boolean;
  written: boolean;
  framed: boolean;
  writeDelay: number;
  onFocus: FocusEventHandler<HTMLTextAreaElement>;
  onPointerDown: PointerEventHandler<HTMLTextAreaElement>;
  className?: string;
}

export function Composer({
  inputRef,
  draft,
  onDraft,
  onSend,
  onStop,
  busy,
  lit,
  written,
  framed,
  writeDelay,
  onFocus,
  onPointerDown,
  className,
}: ComposerProps) {
  const t = useTranslations('Ask');
  const mirror = useRef<HTMLSpanElement>(null);
  const [stacked, setStacked] = useState(false);
  const [height, setHeight] = useState(BAR);
  const [room, setRoom] = useState(0);
  const dictation = useDictation({
    onText: (text, ending) => {
      const said = draft.trim() ? `${draft.trimEnd()} ${text}` : text;
      if (ending === 'send' && !busy) onSend(said);
      else onDraft(said);
    },
    onOutcome: (outcome) =>
      announce(t(`dictation.${outcome}`), outcome === 'denied' ? { icon: MicOff01Icon } : undefined),
  });
  const recording = dictation.phase === 'recording' || dictation.phase === 'transcribing';
  const opening = dictation.phase === 'opening';
  const wasRecording = useRef(false);

  useEffect(() => {
    if (wasRecording.current && !recording) inputRef.current?.focus();
    wasRecording.current = recording;
  }, [recording, inputRef]);
  const typed = draft.trim().length > 0;
  const action = busy
    ? { type: 'button' as const, label: t('stop'), icon: StopIcon, size: 14 }
    : { type: 'submit' as const, label: t('send'), icon: ArrowUp02Icon, size: 16 };

  useLayoutEffect(() => {
    const textarea = inputRef.current;
    if (!textarea) return;
    const resized = new ResizeObserver(() => setRoom(textarea.getBoundingClientRect().width));
    resized.observe(textarea);
    return () => resized.disconnect();
  }, [inputRef]);

  useLayoutEffect(() => {
    const textarea = inputRef.current;
    const line = mirror.current;
    if (!textarea || !line) return;
    const single = room - INSET - ACTIONS_ROOM;
    const overflows = draft.includes('\n') || (room > 0 && line.getBoundingClientRect().width > single - EDGE);
    setStacked(overflows);
    if (overflows !== stacked) return;
    textarea.style.height = 'auto';
    const content = textarea.scrollHeight;
    textarea.style.height = '';
    setHeight(overflows ? Math.min(content, FIELD_MAX) : BAR);
  }, [draft, room, stacked, inputRef]);

  const [sent, setSent] = useState<{ key: number; text: string; stacked: boolean }>();

  const send = () => {
    if (!busy && typed) setSent({ key: Date.now(), text: draft, stacked });
    onSend(draft);
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    send();
  };

  return (
    <form
      onSubmit={submit}
      onKeyDown={(event) => {
        if (!(recording || opening) || event.key !== 'Escape') return;
        event.stopPropagation();
        dictation.cancel();
      }}
      className={cn(
        'relative shrink-0 transition-[margin,background-color,box-shadow,border-radius] duration-300',
        framed && 'mx-1.5 mb-1.5 bg-foreground/[0.04] ring-1 ring-foreground/10 ring-inset',
        className
      )}
      style={framed ? { borderRadius: stacked ? STACKED_RADIUS : BAR / 2 } : undefined}
    >
      <AnimatePresence>
        {!draft && lit && !recording && (
          <motion.span
            key="placeholder"
            aria-hidden
            className="pointer-events-none absolute top-0 left-5 flex h-11 items-center text-base text-foreground sm:text-sm"
            initial={written ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.18 } }}
            transition={{ duration: 0.25 }}
          >
            {written ? (
              <span style={{ opacity: RESTING_OPACITY }}>
                <Spelled text={t('placeholder')} />
              </span>
            ) : (
              <WrittenTwice text={t('placeholder')} delay={writeDelay} />
            )}
          </motion.span>
        )}
      </AnimatePresence>
      <span
        ref={mirror}
        aria-hidden
        className="pointer-events-none invisible absolute top-0 left-0 text-base whitespace-pre sm:text-sm"
      >
        {draft.trimEnd()}
      </span>
      <motion.div
        className={cn('relative overflow-hidden', recording && 'invisible')}
        initial={false}
        animate={{ height: recording ? BAR : height }}
        transition={FIELD}
      >
        <textarea
          ref={inputRef}
          rows={1}
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          onKeyDown={(event) => {
            const composing = event.nativeEvent.isComposing || event.nativeEvent.keyCode === COMPOSING;
            if (event.key !== 'Enter' || event.shiftKey || composing) return;
            event.preventDefault();
            send();
          }}
          onFocus={onFocus}
          onPointerDown={onPointerDown}
          aria-label={t('title')}
          aria-placeholder={t('placeholder')}
          enterKeyHint="send"
          className={cn(
            'block size-full resize-none bg-transparent pt-3 pl-5 text-base leading-5 caret-foreground outline-hidden transition-colors duration-300 [scrollbar-width:none] sm:text-sm',
            draft ? 'text-foreground' : 'text-transparent',
            stacked ? 'overflow-y-auto overscroll-contain pr-5' : 'touch-pinch-zoom overflow-hidden pb-3'
          )}
          style={stacked ? STACKED_FIELD : { paddingRight: ACTIONS_ROOM }}
        />
        <AnimatePresence>
          {sent && !draft && (
            <motion.span
              key={sent.key}
              aria-hidden
              className="pointer-events-none absolute inset-0 overflow-hidden pt-3 pl-5 text-base leading-5 break-words whitespace-pre-wrap text-foreground sm:text-sm"
              style={{ paddingRight: sent.stacked ? INSET : ACTIONS_ROOM }}
              initial={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
              animate={{ opacity: 0, filter: 'blur(6px)', y: -8 }}
              transition={{ duration: 0.35, ease: EASE_SNAP }}
              onAnimationComplete={() => setSent(undefined)}
            >
              {sent.text}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
      <AnimatePresence>
        {recording && (
          <Recording
            key="recording"
            analyser={dictation.analyser}
            transcribing={dictation.phase === 'transcribing'}
            onCancel={dictation.cancel}
            onInsert={dictation.insert}
            onSend={dictation.send}
            className="absolute inset-x-0 bottom-0"
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {lit && !recording && (
          <motion.span
            key="actions"
            className="absolute right-1.5 bottom-1.5 flex h-8 items-center"
            initial={{ opacity: 0, scale: 0.4, filter: 'blur(6px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
            exit={{ opacity: 0, scale: 0.6, filter: 'blur(4px)', transition: { duration: 0.12 } }}
            transition={{ ...SNAPPY, filter: { duration: 0.3 } }}
          >
            {dictation.supported && (
              <button
                type="button"
                aria-label={opening ? t('dictation.cancel') : t('dictate')}
                aria-busy={opening}
                title={opening ? t('dictation.cancel') : t('dictate')}
                onClick={opening ? dictation.cancel : dictation.start}
                className={cn(
                  'grid size-8 cursor-pointer place-items-center rounded-full text-subtle-foreground/70 transition-[color,scale] duration-200 hover:scale-110 hover:text-foreground active:scale-95 motion-reduce:hover:scale-100',
                  focusRing
                )}
              >
                <HugeiconsIcon
                  icon={opening ? Loading03Icon : Mic02Icon}
                  size={18}
                  strokeWidth={1.5}
                  className={cn(opening && 'animate-spin motion-reduce:animate-none')}
                />
              </button>
            )}
            <AnimatePresence initial={false}>
              {(typed || busy) && (
                <motion.span
                  key="send"
                  className="flex items-center pl-1"
                  initial={{ width: 0 }}
                  animate={{ width: 'auto' }}
                  exit={{ width: 0, transition: { ...SNAPPY, delay: 0.08 } }}
                  transition={SNAPPY}
                >
                  <motion.button
                    type={action.type}
                    aria-label={action.label}
                    title={action.label}
                    onClick={(event) => {
                      if (busy && event.detail < 2) onStop();
                    }}
                    initial={{ scale: 0, opacity: 0, filter: 'blur(6px)' }}
                    animate={{ scale: 1, opacity: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
                    exit={{ scale: 0, opacity: 0, filter: 'blur(6px)' }}
                    transition={{ ...SNAPPY, delay: 0.08, filter: { duration: 0.3, delay: 0.08 } }}
                    className={cn('grid size-8 shrink-0 place-items-center rounded-full', glassButton)}
                  >
                    <HugeiconsIcon icon={action.icon} size={action.size} strokeWidth={2} />
                  </motion.button>
                </motion.span>
              )}
            </AnimatePresence>
          </motion.span>
        )}
      </AnimatePresence>
    </form>
  );
}
