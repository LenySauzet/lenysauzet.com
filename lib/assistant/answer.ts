import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  type LanguageModel,
} from 'ai';

import type { Message } from '@/lib/ask/conversation';

import { answerOnly } from './answer-stream';
import { buildInstructions } from './instructions';
import type { Corpus } from './knowledge/corpus';
import { MAX_OUTPUT_TOKENS, MAX_STEPS, providerOptions, REASONING } from './model';
import { PROMPT_VERSION } from './prompts/version';
import { exchangesOf, type AskRequest } from './request';
import { planInput, planTool } from './tools/plan';
import { libraryOf } from './tools/read';


const planOf = (input: unknown) => {
  const plan = planInput.safeParse(input);
  return plan.success ? { read: plan.data.read, button: plan.data.button } : { read: [], button: undefined };
};

export const STREAM_FAILURE = JSON.stringify({ code: 'unavailable' });

export interface AnswerInput {
  request: AskRequest;
  corpus: Corpus;
  model: LanguageModel;
  signal?: AbortSignal;
  today?: string;
  log?: (entry: Record<string, unknown>) => void;
}

export function answer({ request, corpus, model, signal, today, log = console.info }: AnswerInput) {
  const { locale } = request;
  const started = Date.now();
  const library = libraryOf(corpus);

  const failed = (error: unknown) => {
    log({ event: 'ask-error', prompt: PROMPT_VERSION, error: error instanceof Error ? error.name : 'unknown' });
    return STREAM_FAILURE;
  };

  const stream = createUIMessageStream<Message>({
    execute: async ({ writer }) => {
      writer.write({ type: 'start' });
      const tools = { plan: planTool(library, writer) };
      const result = streamText({
        model,
        instructions: buildInstructions({ corpus, locale, today: today ?? new Date().toISOString().slice(0, 10) }),
        messages: await convertToModelMessages(exchangesOf(request)),
        tools,
        stopWhen: isStepCount(MAX_STEPS),
        prepareStep: ({ stepNumber }) => ({
          toolChoice: stepNumber === 0 ? { type: 'tool', toolName: 'plan' } : 'none',
        }),
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        reasoning: REASONING,
        abortSignal: signal,
        providerOptions,
        onError: ({ error }) => failed(error),
        onFinish: ({ steps, totalUsage, finishReason }) =>
          log({
            event: 'ask',
            prompt: PROMPT_VERSION,
            locale,
            turns: request.messages.length,
            steps: steps.length,
            ...planOf(steps[0]?.toolCalls[0]?.input),
            inputTokens: totalUsage.inputTokens,
            cachedTokens: totalUsage.inputTokenDetails?.cacheReadTokens,
            outputTokens: totalUsage.outputTokens,
            finishReason,
            ms: Date.now() - started,
          }),
      });
      writer.merge(
        toUIMessageStream<typeof tools, Message>({
          stream: result.stream,
          sendStart: false,
          sendReasoning: false,
          onError: () => STREAM_FAILURE,
        }).pipeThrough(answerOnly())
      );
    },
    onError: failed,
  });

  return createUIMessageStreamResponse({ stream, headers: { 'Cache-Control': 'no-store' } });
}
