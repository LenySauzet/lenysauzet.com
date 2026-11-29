import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  generateText,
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
import { followUpsFrom, suggestTool } from './tools/suggest';

const planOf = (input: unknown) => {
  const plan = planInput.safeParse(input);
  return plan.success ? { read: plan.data.read, button: plan.data.button } : { read: [], button: undefined };
};

const SUGGEST_NOW = 'Suggest what I could ask you next.';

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
      const exchanges = exchangesOf(request);
      const messages = await convertToModelMessages(exchanges);
      const call = {
        model,
        instructions: buildInstructions({ corpus, locale, today: today ?? new Date().toISOString().slice(0, 10) }),
        tools: { plan: planTool(library, writer), suggest: suggestTool },
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        reasoning: REASONING,
        abortSignal: signal,
        providerOptions,
      };
      const result = streamText({
        ...call,
        messages,
        stopWhen: isStepCount(MAX_STEPS),
        prepareStep: ({ stepNumber }) => ({
          toolChoice: stepNumber === 0 ? { type: 'tool', toolName: 'plan' } : 'none',
        }),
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
      await toUIMessageStream<typeof call.tools, Message>({
        stream: result.stream,
        sendStart: false,
        sendFinish: false,
        sendReasoning: false,
        onError: () => STREAM_FAILURE,
      })
        .pipeThrough(answerOnly())
        .pipeTo(new WritableStream({ write: (chunk) => writer.write(chunk) }));

      try {
        if ((await result.finishReason) !== 'stop' || !(await result.text).trim()) return;
        const suggesting = Date.now();
        const suggested = await generateText({
          ...call,
          messages: [...messages, ...(await result.response).messages, { role: 'user', content: SUGGEST_NOW }],
          toolChoice: { type: 'tool', toolName: 'suggest' },
        });
        const asked = exchanges.flatMap((exchange) => (exchange.role === 'user' ? exchange.parts.map((part) => part.text) : []));
        const followUps = followUpsFrom(suggested.toolCalls[0]?.input, asked);
        if (followUps.length) writer.write({ type: 'data-followUps', data: followUps });
        log({
          event: 'ask-follow-ups',
          prompt: PROMPT_VERSION,
          count: followUps.length,
          inputTokens: suggested.totalUsage.inputTokens,
          cachedTokens: suggested.totalUsage.inputTokenDetails?.cacheReadTokens,
          outputTokens: suggested.totalUsage.outputTokens,
          ms: Date.now() - suggesting,
        });
      } catch (error) {
        log({ event: 'ask-follow-ups', prompt: PROMPT_VERSION, error: error instanceof Error ? error.name : 'unknown' });
      } finally {
        writer.write({ type: 'finish' });
      }
    },
    onError: failed,
  });

  return createUIMessageStreamResponse({ stream, headers: { 'Cache-Control': 'no-store' } });
}
