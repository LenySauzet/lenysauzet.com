'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { failureFrom } from '@/lib/ask/conversation';

const TRANSCRIBE_API = '/api/ask/transcribe';
const MAX_SECONDS = 60;
const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'];

type Phase = 'idle' | 'opening' | 'recording' | 'transcribing';

export type Ending = 'insert' | 'send';

type Outcome = 'denied' | 'empty' | 'rate-limited' | 'failed';

interface Session {
  stream: MediaStream;
  recorder: MediaRecorder;
  context: AudioContext;
  chunks: Blob[];
  timer: number;
}

interface DictationOptions {
  onText: (text: string, ending: Ending) => void;
  onOutcome: (outcome: Outcome) => void;
}

const never = () => () => {};

const canRecord = () => typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);

async function transcribe(audio: Blob, signal: AbortSignal) {
  const form = new FormData();
  form.append('audio', audio, 'dictation');
  const response = await fetch(TRANSCRIBE_API, { method: 'POST', body: form, signal });
  if (!response.ok) throw new Error(await response.text());
  const { text } = (await response.json()) as { text?: unknown };
  return typeof text === 'string' ? text.trim() : '';
}

export function useDictation(options: DictationOptions) {
  const supported = useSyncExternalStore(never, canRecord, () => false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const session = useRef<Session | null>(null);
  const attempt = useRef(0);
  const transcription = useRef<AbortController | null>(null);
  const handlers = useRef(options);

  useEffect(() => {
    handlers.current = options;
  });

  const release = useCallback(() => {
    const current = session.current;
    if (!current) return;
    session.current = null;
    window.clearTimeout(current.timer);
    for (const track of current.stream.getTracks()) track.stop();
    void current.context.close();
    setAnalyser(null);
  }, []);

  const cancel = useCallback(() => {
    attempt.current += 1;
    transcription.current?.abort();
    transcription.current = null;
    const current = session.current;
    if (current) {
      current.recorder.onstop = null;
      if (current.recorder.state !== 'inactive') current.recorder.stop();
    }
    release();
    setPhase('idle');
  }, [release]);

  useEffect(() => cancel, [cancel]);

  const finish = useCallback(
    async (ending: Ending) => {
      const current = session.current;
      if (!current || current.recorder.state === 'inactive') return;
      window.clearTimeout(current.timer);
      const stopped = new Promise((resolve) => (current.recorder.onstop = resolve));
      current.recorder.stop();
      await stopped;
      const audio = new Blob(current.chunks, { type: current.recorder.mimeType });
      release();
      setPhase('transcribing');
      const controller = new AbortController();
      transcription.current = controller;
      try {
        const text = await transcribe(audio, controller.signal);
        if (controller.signal.aborted) return;
        setPhase('idle');
        if (text) handlers.current.onText(text, ending);
        else handlers.current.onOutcome('empty');
      } catch (error) {
        if (controller.signal.aborted) return;
        setPhase('idle');
        handlers.current.onOutcome(failureFrom(error) === 'rate-limited' ? 'rate-limited' : 'failed');
      } finally {
        if (transcription.current === controller) transcription.current = null;
      }
    },
    [release]
  );

  const start = useCallback(async () => {
    const id = (attempt.current += 1);
    setPhase('opening');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
    } catch (error) {
      if (id !== attempt.current) return;
      setPhase('idle');
      const denied = error instanceof DOMException && ['NotAllowedError', 'SecurityError'].includes(error.name);
      handlers.current.onOutcome(denied ? 'denied' : 'failed');
      return;
    }
    if (id !== attempt.current) {
      for (const track of stream.getTracks()) track.stop();
      return;
    }
    let context: AudioContext | undefined;
    try {
      const mimeType = MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      context = new AudioContext();
      const node = context.createAnalyser();
      node.fftSize = 1024;
      context.createMediaStreamSource(stream).connect(node);
      if (context.state === 'suspended') void context.resume();
      recorder.start();
      const timer = window.setTimeout(() => void finish('insert'), MAX_SECONDS * 1000);
      session.current = { stream, recorder, context, chunks, timer };
      setAnalyser(node);
      setPhase('recording');
    } catch {
      for (const track of stream.getTracks()) track.stop();
      void context?.close();
      setPhase('idle');
      handlers.current.onOutcome('failed');
    }
  }, [finish]);

  return {
    supported,
    phase,
    analyser,
    start,
    cancel,
    insert: useCallback(() => finish('insert'), [finish]),
    send: useCallback(() => finish('send'), [finish]),
  };
}
