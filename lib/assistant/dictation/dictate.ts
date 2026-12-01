import { transcribe, type LanguageModel } from 'ai';

import { errorName, type Log } from '../answer/log';
import { PROMPT_VERSION } from '../instructions/version';
import type { Corpus } from '../knowledge/corpus';
import { DICTATION_MODEL } from '../model';
import { cleanUp } from './cleanup';
import { vocabularyOf } from './vocabulary';

interface DictateInput {
  audio: Uint8Array;
  corpus: Corpus;
  model: LanguageModel;
  transcriber?: Parameters<typeof transcribe>[0]['model'];
  signal?: AbortSignal;
  log?: Log;
}

export async function dictate({
  audio,
  corpus,
  model,
  transcriber = DICTATION_MODEL,
  signal,
  log = console.info,
}: DictateInput) {
  const started = Date.now();
  const vocabulary = vocabularyOf(corpus);
  try {
    const heard = await transcribe({
      model: transcriber,
      audio,
      abortSignal: signal,
      providerOptions: { gateway: { zeroDataRetention: true }, mistral: { contextBias: vocabulary } },
    });
    const text = heard.text.trim() ? await cleanUp({ model, transcript: heard.text, vocabulary, signal }) : '';
    log({
      event: 'ask-dictation',
      prompt: PROMPT_VERSION,
      seconds: heard.durationInSeconds,
      empty: !text,
      ms: Date.now() - started,
    });
    return text;
  } catch (error) {
    log({ event: 'ask-dictation', prompt: PROMPT_VERSION, error: errorName(error) });
    throw error;
  }
}
