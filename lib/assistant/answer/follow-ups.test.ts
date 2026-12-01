import { MockLanguageModelV4 } from 'ai/test';
import { describe, expect, it, vi } from 'vitest';

import { FOLLOW_UPS_DEADLINE_MS, suggestFollowUps } from './follow-ups';

describe('suggestFollowUps', () => {
  it('gives up at once, and stops asking, when the turn has used its time', async () => {
    let aborted = false;
    const model = new MockLanguageModelV4({
      doGenerate: ({ abortSignal }) =>
        new Promise<never>((_, reject) =>
          abortSignal?.addEventListener('abort', () => {
            aborted = true;
            reject(abortSignal.reason);
          })
        ),
    });
    const suggesting = suggestFollowUps({ call: { model }, messages: [], planned: [], asked: [], log: vi.fn() });

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const taken = suggesting.take(Date.now() - FOLLOW_UPS_DEADLINE_MS);
    await vi.advanceTimersByTimeAsync(0);
    vi.useRealTimers();

    expect(await taken).toEqual([]);
    expect(aborted).toBe(true);
  });
});
