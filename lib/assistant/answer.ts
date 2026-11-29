import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  generateText,
  isStepCount,
  type ModelMessage,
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
import { documentsOf, planInput, planTool } from './tools/plan';
import { libraryOf } from './tools/read';
import { followUpsFrom, suggestTool } from './tools/suggest';

const planOf = (input: unknown) => {
  const plan = planInput.safeParse(input);
  return plan.success ? { read: documentsOf(plan.data.read), button: plan.data.button } : { read: [], button: undefined };
};

const SUGGEST_NOW = 'Suggest what I could ask you next, once you have given the answer you planned.';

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
      const asked = exchanges.flatMap((exchange) => (exchange.role === 'user' ? exchange.parts.map((part) => part.text) : []));
      const suggest = async (planned: ModelMessage[]) => {
        const begun = Date.now();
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
            inputTokens: suggested.totalUsage.inputTokens,
            cachedTokens: suggested.totalUsage.inputTokenDetails?.cacheReadTokens,
            outputTokens: suggested.totalUsage.outputTokens,
            ms: Date.now() - begun,
          });
          return followUps;
        } catch (error) {
          log({ event: 'ask-follow-ups', prompt: PROMPT_VERSION, error: error instanceof Error ? error.name : 'unknown' });
          return [];
        }
      };
      let suggesting: Promise<string[]> = Promise.resolve([]);
      const result = streamText({
        ...call,
        messages,
        stopWhen: isStepCount(MAX_STEPS),
        prepareStep: ({ stepNumber }) => ({
          toolChoice: stepNumber === 0 ? { type: 'tool', toolName: 'plan' } : 'none',
        }),
        onStepEnd: ({ stepNumber, response }) => {
          if (stepNumber !== 0) return;
          writer.write({ type: 'message-metadata', messageMetadata: { thought: Date.now() - started } });
          suggesting = suggest(response.messages);
        },
        onError: ({ error }) => failed(error),
        onEnd: ({ steps, totalUsage, finishReason }) =>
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

      const written = await Promise.all([result.finishReason, result.text]).then(
        ([reason, text]) => reason === 'stop' && text.trim() !== '',
        () => false
      );
      const followUps = written ? await suggesting : [];
      if (followUps.length) writer.write({ type: 'data-followUps', data: followUps });
      writer.write({ type: 'finish' });
    },
    onError: failed,
  });

  return createUIMessageStreamResponse({ stream, headers: { 'Cache-Control': 'no-store' } });
}
