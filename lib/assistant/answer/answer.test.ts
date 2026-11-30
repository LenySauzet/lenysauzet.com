import { readUIMessageStream, simulateReadableStream, type UIMessageChunk } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { describe, expect, it, vi } from 'vitest';

import { actionOf, sourcesOf, textOf } from '@/lib/ask/conversation';
import type { Message } from '@/lib/ask/protocol';
import { sampleCorpus } from '@/test/ask';

import { answer, STREAM_FAILURE } from './answer';
import { parseAskRequest } from '../request';

const usage = {
  inputTokens: { total: 900, noCache: 900, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 40, text: 40, reasoning: undefined },
};

const finish = (unified: 'stop' | 'tool-calls') => ({
  type: 'finish' as const,
  finishReason: { unified, raw: undefined },
  logprobs: undefined,
  usage,
});

const toolCall = (toolCallId: string, toolName: string, input: object) => ({
  type: 'tool-call' as const,
  toolCallId,
  toolName,
  input: JSON.stringify(input),
});

const steps = [
  [
    toolCall('1', 'plan', { gist: 'available now', read: ['project:gitglow', 'faq:team'], button: 'book' }),
    finish('tool-calls'),
  ],
  [
    { type: 'text-start' as const, id: 't' },
    { type: 'text-delta' as const, id: 't', delta: 'Yes, I am available ' },
    { type: 'text-delta' as const, id: 't', delta: 'right away.' },
    { type: 'text-end' as const, id: 't' },
    finish('stop'),
  ],
];

type StreamPart = (typeof steps)[number][number];

const suggested = (questions: string[]) => async () => ({
  content: [toolCall('2', 'suggest', { questions })],
  finishReason: { unified: 'tool-calls' as const, raw: undefined },
  usage,
  warnings: [],
});

const scripted = (
  doGenerate = suggested(['Which stack?', 'are you available?', 'Which stack?', 'What was hard?', 'Why Paris?'])
) => {
  let call = 0;
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream<StreamPart>({ chunks: steps[call++]!, chunkDelayInMs: null }),
    }),
    doGenerate,
  });
};

const request = parseAskRequest({
  messages: [{ id: 'q', role: 'user', parts: [{ type: 'text', text: 'Are you available?' }] }],
  surface: 'portfolio',
  locale: 'fr',
});
if (!request.success) throw new Error('the sample request is invalid');

async function chunksOf(response: Response) {
  const chunks: UIMessageChunk[] = [];
  const text = await response.text();
  for (const line of text.split('\n')) {
    if (line.startsWith('data: ') && line !== 'data: [DONE]') chunks.push(JSON.parse(line.slice(6)));
  }
  return chunks;
}

async function messageOf(chunks: UIMessageChunk[]) {
  let last: Message | undefined;
  const stream = simulateReadableStream({ chunks, initialDelayInMs: null, chunkDelayInMs: null });
  for await (const message of readUIMessageStream<Message>({ stream })) last = message;
  return last!;
}

describe('answer', () => {
  it('streams the step, the text, the sources and the action, with the corpus in its instructions', async () => {
    const model = scripted();
    const log = vi.fn();
    const response = answer({ request: request.data, corpus: sampleCorpus(), model, today: '2026-11-28', log });

    const chunks = await chunksOf(response);
    expect(chunks).toContainEqual({ type: 'data-status', data: 'projects', transient: true });
    const message = await messageOf(chunks.filter((chunk) => !('transient' in chunk && chunk.transient)));
    expect(textOf(message)).toBe('Yes, I am available right away.');
    expect(sourcesOf(message)).toEqual([
      { type: 'source-url', sourceId: 'project:gitglow', url: 'https://gitglow.lenysauzet.com', title: 'GitGlow' },
    ]);
    expect(actionOf(message)).toBe('book');

    const prompt = model.doStreamCalls[0]!.prompt;
    expect(JSON.stringify(prompt[0])).toContain('You are the AI version of Lény Sauzet');
    expect(JSON.stringify(prompt[0])).toContain('reading the portfolio in French');
    expect(model.doStreamCalls[0]!.maxOutputTokens).toBe(600);
    expect(model.doStreamCalls.map((call) => call.toolChoice?.type)).toEqual(['tool', 'none']);
    expect(model.doStreamCalls[0]!.toolChoice).toEqual({ type: 'tool', toolName: 'plan' });
  });

  it('suggests up to three new follow-ups from the plan while the answer is written, shown once it is, with the same tools so the prompt cache holds', async () => {
    const model = scripted();
    const chunks = await chunksOf(answer({ request: request.data, corpus: sampleCorpus(), model, log: vi.fn() }));

    const types = chunks.map((chunk) => chunk.type);
    expect(types.indexOf('data-followUps')).toBeGreaterThan(types.lastIndexOf('text-end'));
    expect(types.at(-1)).toBe('finish');
    const message = await messageOf(chunks.filter((chunk) => !('transient' in chunk && chunk.transient)));
    expect(message.parts.find((part) => part.type === 'data-followUps')?.data).toEqual([
      'Which stack?',
      'What was hard?',
      'Why Paris?',
    ]);

    const [suggesting] = model.doGenerateCalls;
    expect(suggesting!.toolChoice).toEqual({ type: 'tool', toolName: 'suggest' });
    expect(model.doStreamCalls[0]!.providerOptions).toMatchObject({ anthropic: { disableParallelToolUse: true } });
    expect(suggesting!.tools).toEqual(model.doStreamCalls[0]!.tools);
    expect(suggesting!.prompt[0]).toEqual(model.doStreamCalls[0]!.prompt[0]);
    expect(JSON.stringify(suggesting!.prompt)).toContain('available now');
    expect(JSON.stringify(suggesting!.prompt)).not.toContain('Yes, I am available');
    expect(suggesting!.prompt.at(-1)!.role).toBe('user');
    expect(message.metadata?.thought).toBeGreaterThanOrEqual(0);
  });

  it('keeps the answer whole when suggesting fails', async () => {
    const model = scripted(async () => {
      throw new Error('overloaded');
    });
    const log = vi.fn();
    const chunks = await chunksOf(answer({ request: request.data, corpus: sampleCorpus(), model, log }));

    expect(chunks.some((chunk) => chunk.type === 'error' || chunk.type === 'data-followUps')).toBe(false);
    expect(textOf(await messageOf(chunks))).toBe('Yes, I am available right away.');
    expect(log).toHaveBeenCalledWith(expect.objectContaining({ event: 'ask-follow-ups', error: 'Error' }));
  });

  it('logs the turn without a word of the conversation', async () => {
    const model = scripted();
    const log = vi.fn();
    await (await answer({ request: request.data, corpus: sampleCorpus(), model, log })).text();

    const entries = log.mock.calls.map(([entry]) => entry);
    expect(entries).toHaveLength(2);
    expect(entries).toContainEqual(
      expect.objectContaining({ event: 'ask', locale: 'fr', steps: 2, read: ['project:gitglow'], button: 'book', inputTokens: 1800 })
    );
    expect(entries).toContainEqual(expect.objectContaining({ event: 'ask-follow-ups', count: 3, inputTokens: 900 }));
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/available|stack/i);
  });

  it('ends a failing model with the unavailable code, never its error', async () => {
    const model = new MockLanguageModelV4({
      doStream: async () => {
        throw new Error('Gateway key sk-secret rejected');
      },
    });
    const log = vi.fn();
    const chunks = await chunksOf(answer({ request: request.data, corpus: sampleCorpus(), model, log }));
    expect(chunks).toContainEqual({ type: 'error', errorText: STREAM_FAILURE });
    expect(JSON.stringify(chunks)).not.toContain('sk-secret');
    expect(JSON.stringify(log.mock.calls)).not.toContain('sk-secret');
    expect(log.mock.calls.filter(([entry]) => entry.event === 'ask-error')).toHaveLength(1);
  });
});
