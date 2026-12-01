import type { GatewayProviderOptions } from '@ai-sdk/gateway';

export const ASK_MODEL = 'anthropic/claude-haiku-5.5';
export const DICTATION_MODEL = 'mistral/voxtral-mini-transcribe-3';
const FALLBACK_MODELS = ['openai/gpt-5-mini', 'google/gemini-2.5-flash'];

export const REASONING = 'none' as const;
export const MAX_OUTPUT_TOKENS = 600;
export const MAX_STEPS = 2;

export const modelOf = (override?: string) => override ?? ASK_MODEL;

export const providerOptions = {
  gateway: {
    models: FALLBACK_MODELS,
    tags: ['ask'],
    caching: 'auto',
    zeroDataRetention: true,
  } satisfies GatewayProviderOptions,
  anthropic: { disableParallelToolUse: true },
  openai: { parallelToolCalls: false },
};
