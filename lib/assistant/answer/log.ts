import type { LanguageModelUsage } from 'ai';

export type Log = (entry: Record<string, unknown>) => void;

export const errorName = (error: unknown) => (error instanceof Error ? error.name : 'unknown');

export const usageOf = (usage: LanguageModelUsage) => ({
  inputTokens: usage.inputTokens,
  cachedTokens: usage.inputTokenDetails?.cacheReadTokens,
  outputTokens: usage.outputTokens,
});
