import { readUIMessageStream, simulateReadableStream, type UIMessageChunk } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { describe, expect, it, vi } from 'vitest';

import { actionOf, choicesOf, followUpsOf, sourcesOf, textOf } from '@/lib/ask/conversation';
import type { Message } from '@/lib/ask/protocol';
import { sampleCorpus } from '@/test/ask';

import { parseAskRequest } from '../request';
import { answer, STREAM_FAILURE } from './answer';
import { FOLLOW_UPS_GRACE_MS } from './follow-ups';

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

type StreamPart = (typeof steps)[number][number] | { type: 'error'; error: unknown };

const suggested = (questions: string[]) => async () => ({
  content: [toolCall('2', 'suggest', { questions })],
  finishReason: { unified: 'tool-calls' as const, raw: undefined },
  usage,
  warnings: [],
});

type Generate = NonNullable<ConstructorParameters<typeof MockLanguageModelV4>[0]>['doGenerate'];

const scripted = (
  doGenerate: Generate = suggested([
    'Which stack?',
    'are you available?',
    'Which stack?',
    'What was hard?',
    'Why Paris?',
  ]),
  script: StreamPart[][] = steps
) => {
  let call = 0;
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream<StreamPart>({ chunks: script[call++]!, chunkDelayInMs: null }),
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

const asking = [
  [
    toolCall('1', 'plan', {
      ask: { question: 'Which kind of work?', choices: ['For the web', 'For AI'] },
      read: ['project:gitglow'],
      gist: 'ask which',
      button: 'book',
    }),
    finish('tool-calls'),
  ],
  [
    { type: 'text-start' as const, id: 't' },
    { type: 'text-delta' as const, id: 't', delta: 'A written answer.' },
    { type: 'text-end' as const, id: 't' },
    finish('stop'),
  ],
];

const requestOf = (messages: unknown[]) => {
  const parsed = parseAskRequest({ messages, surface: 'portfolio', locale: 'en' });
  if (!parsed.success) throw new Error('the sample request is invalid');
  return parsed.data;
};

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
    expect(model.doStreamCalls[0]!.providerOptions).toMatchObject({
      gateway: { zeroDataRetention: true },
      anthropic: { disableParallelToolUse: true },
    });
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

  it('closes the stream without follow-ups that come too late, and stops asking for them', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    let aborted = false;
    const model = scripted(
      ({ abortSignal }) =>
        new Promise<never>((_, reject) =>
          abortSignal?.addEventListener('abort', () => {
            aborted = true;
            reject(abortSignal.reason);
          })
        )
    );
    let done = false;
    const reading = chunksOf(answer({ request: request.data, corpus: sampleCorpus(), model, log: vi.fn() })).finally(
      () => (done = true)
    );
    for (let waited = 0; !done && waited <= FOLLOW_UPS_GRACE_MS * 2; waited += 100) {
      await vi.advanceTimersByTimeAsync(100);
    }
    const chunks = await reading;
    vi.useRealTimers();

    expect(chunks.map((chunk) => chunk.type)).not.toContain('data-followUps');
    expect(chunks.at(-1)?.type).toBe('finish');
    expect(textOf(await messageOf(chunks))).toBe('Yes, I am available right away.');
    expect(aborted).toBe(true);
  });

  it('writes the answer even when the model calls suggest beside plan', async () => {
    let call = 0;
    const parallel = [
      [
        toolCall('1', 'plan', { gist: 'available now', read: [], button: 'none' }),
        toolCall('3', 'suggest', { questions: ['Why?'] }),
        finish('tool-calls'),
      ],
      steps[1]!,
    ];
    const model = new MockLanguageModelV4({
      doStream: async () => ({
        stream: simulateReadableStream<StreamPart>({ chunks: parallel[call++]!, chunkDelayInMs: null }),
      }),
      doGenerate: suggested(['Which stack?']),
    });
    const chunks = await chunksOf(answer({ request: request.data, corpus: sampleCorpus(), model, log: vi.fn() }));

    expect(model.doStreamCalls).toHaveLength(2);
    expect(textOf(await messageOf(chunks))).toBe('Yes, I am available right away.');
  });

  it('logs the turn without a word of the conversation', async () => {
    const model = scripted();
    const log = vi.fn();
    await (await answer({ request: request.data, corpus: sampleCorpus(), model, log })).text();

    const entries = log.mock.calls.map(([entry]) => entry);
    expect(entries).toHaveLength(2);
    expect(entries).toContainEqual(
      expect.objectContaining({
        event: 'ask',
        locale: 'fr',
        steps: 2,
        read: ['project:gitglow'],
        button: 'book',
        inputTokens: 1800,
      })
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

  it('asks back in the plan’s own words, then stops: nothing read, offered or suggested', async () => {
    const model = scripted(undefined, asking);
    const log = vi.fn();
    const chunks = await chunksOf(answer({ request: request.data, corpus: sampleCorpus(), model, log }));
    const message = await messageOf(chunks.filter((chunk) => !('transient' in chunk && chunk.transient)));

    expect(textOf(message)).toBe('Which kind of work?');
    expect(choicesOf(message)).toEqual(['For the web', 'For AI']);
    expect(followUpsOf(message)).toEqual([]);
    expect(sourcesOf(message)).toEqual([]);
    expect(actionOf(message)).toBeUndefined();
    expect(model.doStreamCalls).toHaveLength(1);
    expect(model.doGenerateCalls).toHaveLength(0);
    expect(log).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'ask', steps: 1, choices: 2, read: [], button: 'none' })
    );
  });

  it('answers right after asking, even when the model would ask again, and suggests follow-ups', async () => {
    const model = scripted(undefined, asking);
    const conversation = requestOf([
      { id: 'q0', role: 'user', parts: [{ type: 'text', text: 'Your stack?' }] },
      {
        id: 'a0',
        role: 'assistant',
        parts: [
          { type: 'text', text: 'Which kind of work?' },
          { type: 'data-choices', data: ['For the web', 'For AI'] },
        ],
      },
      { id: 'q1', role: 'user', parts: [{ type: 'text', text: 'Not sure' }] },
    ]);
    const chunks = await chunksOf(answer({ request: conversation, corpus: sampleCorpus(), model, log: vi.fn() }));
    const message = await messageOf(chunks.filter((chunk) => !('transient' in chunk && chunk.transient)));

    expect(choicesOf(message)).toEqual([]);
    expect(followUpsOf(message).length).toBeGreaterThan(0);
    expect(textOf(message)).toBe('A written answer.');
    expect(JSON.stringify(model.doStreamCalls[1]!.prompt)).toContain('Do not ask them which they mean');
  });

  it('writes no question back when the stream failed after the plan asked', async () => {
    const failing = [[asking[0]![0]!, { type: 'error' as const, error: new Error('overloaded') }, asking[0]![1]!]];
    const model = scripted(undefined, failing);
    const chunks = await chunksOf(answer({ request: request.data, corpus: sampleCorpus(), model, log: vi.fn() }));

    expect(chunks).toContainEqual({ type: 'error', errorText: STREAM_FAILURE });
    expect(chunks.some((chunk) => chunk.type === 'text-delta')).toBe(false);
  });
});
