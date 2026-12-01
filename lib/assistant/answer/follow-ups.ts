import { generateText, type ModelMessage } from 'ai';

import { PROMPT_VERSION } from '../instructions/version';
import { followUpsFrom } from '../tools/suggest';
import { errorName, usageOf, type Log } from './log';

const SUGGEST_NOW = 'Suggest what I could ask you next, once you have given the answer you planned.';

export const FOLLOW_UPS_GRACE_MS = 6000;
export const FOLLOW_UPS_DEADLINE_MS = 25_000;

type Call = Omit<Parameters<typeof generateText>[0], 'prompt' | 'messages' | 'toolChoice'>;

interface FollowUpsInput {
  call: Call;
  messages: ModelMessage[];
  planned: ModelMessage[];
  asked: string[];
  log: Log;
}

async function suggest({ call, messages, planned, asked, log }: FollowUpsInput) {
  const started = Date.now();
  try {
    const suggested = await generateText({
      ...call,
      messages: [...messages, ...planned, { role: 'user', content: SUGGEST_NOW }],
      toolChoice: { type: 'tool', toolName: 'suggest' },
    });
    const followUps = followUpsFrom(suggested.toolCalls[0]?.input, asked);
    log({
      event: 'ask-follow-ups',
      prompt: PROMPT_VERSION,
      count: followUps.length,
      ...usageOf(suggested.totalUsage),
      ms: Date.now() - started,
    });
    return followUps;
  } catch (error) {
    log({ event: 'ask-follow-ups', prompt: PROMPT_VERSION, error: errorName(error) });
    return [];
  }
}

export function suggestFollowUps(input: FollowUpsInput) {
  const late = new AbortController();
  const { abortSignal } = input.call;
  const suggesting = suggest({
    ...input,
    call: { ...input.call, abortSignal: abortSignal ? AbortSignal.any([abortSignal, late.signal]) : late.signal },
  });
  return {
    take: (started: number) =>
      new Promise<string[]>((resolve) => {
        const wait = Math.max(0, Math.min(FOLLOW_UPS_GRACE_MS, FOLLOW_UPS_DEADLINE_MS - (Date.now() - started)));
        const timer = setTimeout(() => {
          late.abort();
          resolve([]);
        }, wait);
        void suggesting.then((followUps) => {
          clearTimeout(timer);
          resolve(followUps);
        });
      }),
    drop: () => late.abort(),
  };
}
