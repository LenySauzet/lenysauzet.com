import { MockLanguageModelV4, MockTranscriptionModelV4 } from 'ai/test';
import { describe, expect, it, vi } from 'vitest';

import { sampleCorpus } from '@/test/ask';

import { cleanupInstructions } from './cleanup';
import { dictate } from './dictate';
import { audioOf, MAX_AUDIO_BYTES } from './request';
import { vocabularyOf } from './vocabulary';

const corpus = () => {
  const sample = sampleCorpus();
  return {
    ...sample,
    profile: {
      ...sample.profile,
      experience: [
        {
          company: 'Tolk.ai',
          role: 'Engineer',
          contract: 'work-study' as const,
          start: '2024',
          summary: 'Genii.',
          highlights: ['RAG'],
          stack: [],
        },
      ],
    },
  };
};

type Call = Parameters<MockTranscriptionModelV4['doGenerate']>[0];

const heard = (text: string, calls: Call[] = []) =>
  new MockTranscriptionModelV4({
    doGenerate: async (options) => {
      calls.push(options);
      return {
        text,
        segments: [],
        language: 'fr',
        durationInSeconds: 2,
        warnings: [],
        response: { timestamp: new Date(), modelId: 'voxtral' },
      };
    },
  });

const cleaned = (text: string) =>
  new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: 'text', text }],
      finishReason: { unified: 'stop', raw: undefined },
      usage: {
        inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined },
        outputTokens: { total: 5, text: 5, reasoning: undefined },
      },
      warnings: [],
    }),
  });

describe('vocabularyOf', () => {
  it('names Lény, his employers, schools and projects once each', () => {
    const vocabulary = vocabularyOf(corpus());

    expect(vocabulary).toEqual(expect.arrayContaining(['Lény Sauzet', 'Lény', 'Tolk.ai', 'GitGlow']));
    expect(new Set(vocabulary).size).toBe(vocabulary.length);
  });
});

describe('cleanupInstructions', () => {
  it('spells the vocabulary and never answers', () => {
    const instructions = cleanupInstructions(['Tolk.ai', 'Ankhora']);

    expect(instructions).toContain('Tolk.ai, Ankhora');
    expect(instructions).toMatch(/You never answer/);
  });
});

describe('dictate', () => {
  it('transcribes with the vocabulary and zero retention, then cleans up, binding French punctuation', async () => {
    const calls: Call[] = [];
    const transcriber = heard('Euh, est-ce que vous êtes, vous êtes disponible ?', calls);
    const model = cleaned('Est-ce que vous êtes disponible ?');
    const log = vi.fn();

    const text = await dictate({ audio: new Uint8Array([1, 2]), corpus: corpus(), model, transcriber, log });

    expect(text).toBe('Est-ce que vous êtes disponible ?');
    expect(calls[0]!.providerOptions).toMatchObject({
      gateway: { zeroDataRetention: true },
      mistral: { contextBias: expect.arrayContaining(['Tolk.ai', 'GitGlow']) },
    });
    expect(JSON.stringify(model.doGenerateCalls[0]!.prompt)).toContain('<transcript>Euh, est-ce que vous êtes');
    expect(model.doGenerateCalls[0]!.providerOptions).toMatchObject({ gateway: { zeroDataRetention: true } });
    expect(log).toHaveBeenCalledWith(expect.objectContaining({ event: 'ask-dictation', seconds: 2, empty: false }));
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/disponible/);
  });

  it('returns nothing for silence, without calling the cleanup', async () => {
    const model = cleaned('should not run');

    const text = await dictate({
      audio: new Uint8Array([1]),
      corpus: corpus(),
      model,
      transcriber: heard('  '),
      log: vi.fn(),
    });

    expect(text).toBe('');
    expect(model.doGenerateCalls).toHaveLength(0);
  });

  it('logs the failure by name and rethrows it', async () => {
    const transcriber = new MockTranscriptionModelV4({
      doGenerate: async () => {
        throw new Error('Gateway key sk-secret rejected');
      },
    });
    const log = vi.fn();

    await expect(
      dictate({ audio: new Uint8Array([1]), corpus: corpus(), model: cleaned(''), transcriber, log })
    ).rejects.toThrow();
    expect(JSON.stringify(log.mock.calls)).not.toContain('sk-secret');
    expect(log).toHaveBeenCalledWith(expect.objectContaining({ event: 'ask-dictation', error: expect.any(String) }));
  });
});

describe('audioOf', () => {
  const post = (file?: File) => {
    const form = new FormData();
    if (file) form.append('audio', file);
    return form;
  };

  it('reads an audio file within the limit', async () => {
    const audio = await audioOf(post(new File([new Uint8Array([1, 2, 3])], 'q.webm', { type: 'audio/webm' })));

    expect(audio).toEqual(new Uint8Array([1, 2, 3]));
  });

  it('refuses no file, another type, an empty file and one past the limit', async () => {
    expect(await audioOf(post())).toBeUndefined();
    expect(await audioOf(post(new File(['hi'], 'q.txt', { type: 'text/plain' })))).toBeUndefined();
    expect(await audioOf(post(new File([], 'q.webm', { type: 'audio/webm' })))).toBeUndefined();
    expect(
      await audioOf(post(new File([new Uint8Array(MAX_AUDIO_BYTES + 1)], 'q.webm', { type: 'audio/webm' })))
    ).toBeUndefined();
  });
});
