import { generateText, type ModelMessage } from 'ai';

import { PROMPT_VERSION } from '../instructions/version';
import { followUpsFrom } from '../tools/suggest';
import { errorName, usageOf, type Log } from './log';

const SUGGEST_NOW = 'Suggest what I could ask you next, once you have given the answer you planned.';

type Call = Omit<Parameters<typeof generateText>[0], 'prompt' | 'messages' | 'toolChoice'>;

interface FollowUpsInput {
  call: Call;
  messages: ModelMessage[];
  planned: ModelMessage[];
  asked: string[];
  log: Log;
}

export async function suggestFollowUps({ call, messages, planned, asked, log }: FollowUpsInput) {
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
