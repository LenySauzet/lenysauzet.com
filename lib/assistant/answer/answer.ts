import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  type LanguageModel,
} from 'ai';

import type { Message } from '@/lib/ask/protocol';

import { PROMPT_VERSION } from '../instructions/version';
import { buildInstructions } from '../instructions/instructions';
import type { Corpus } from '../knowledge/corpus';
import { libraryOf } from '../knowledge/library';
import { MAX_OUTPUT_TOKENS, MAX_STEPS, providerOptions, REASONING } from '../model';
import { askedLast, exchangesOf, type AskRequest } from '../request';
import { decide, planInput, planTool } from '../tools/plan';
import { suggestTool } from '../tools/suggest';
import { suggestFollowUps } from './follow-ups';
import { errorName, usageOf, type Log } from './log';
import { answerOnly } from './stream';

const decisionOf = (input: unknown, mayAsk: boolean) => {
  const plan = planInput.safeParse(input);
  return plan.success ? decide(plan.data, mayAsk) : undefined;
};

export const STREAM_FAILURE = JSON.stringify({ code: 'unavailable' });

interface AnswerInput {
  request: AskRequest;
  corpus: Corpus;
  model: LanguageModel;
  signal?: AbortSignal;
  today?: string;
  log?: Log;
}

export function answer({ request, corpus, model, signal, today, log = console.info }: AnswerInput) {
  const { locale } = request;
  const started = Date.now();
  const library = libraryOf(corpus);

  const failed = (error: unknown) => {
    log({ event: 'ask-error', prompt: PROMPT_VERSION, error: errorName(error) });
    return STREAM_FAILURE;
  };

  const stream = createUIMessageStream<Message>({
    execute: async ({ writer }) => {
      writer.write({ type: 'start' });
      const exchanges = exchangesOf(request);
      const mayAsk = !askedLast(exchanges);
      const messages = await convertToModelMessages(exchanges);
      const call = {
        model,
        instructions: buildInstructions({ corpus, locale, today: today ?? new Date().toISOString().slice(0, 10) }),
        tools: { plan: planTool({ library, writer, mayAsk }), suggest: suggestTool },
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        reasoning: REASONING,
        abortSignal: signal,
        providerOptions,
      };
      const asked = exchanges.flatMap((exchange) => (exchange.role === 'user' ? [exchange.parts[0].text] : []));
      const askingIn = (steps: { toolCalls: { input: unknown }[] }[]) =>
        decisionOf(steps[0]?.toolCalls[0]?.input, mayAsk)?.ask;
      let suggesting: ReturnType<typeof suggestFollowUps> | undefined;
      const result = streamText({
        ...call,
        messages,
        stopWhen: [isStepCount(MAX_STEPS), ({ steps }) => askingIn(steps) !== undefined],
        prepareStep: ({ stepNumber }) => ({
          toolChoice: stepNumber === 0 ? { type: 'tool', toolName: 'plan' } : 'none',
        }),
        onStepEnd: ({ stepNumber, response, toolCalls }) => {
          if (stepNumber !== 0) return;
          writer.write({ type: 'message-metadata', messageMetadata: { thought: Date.now() - started } });
          if (decisionOf(toolCalls[0]?.input, mayAsk)?.ask) return;
          suggesting = suggestFollowUps({ call, messages, planned: response.messages, asked, log });
        },
        onError: ({ error }) => failed(error),
        onEnd: ({ steps, totalUsage, finishReason }) => {
          const plan = decisionOf(steps[0]?.toolCalls[0]?.input, mayAsk);
          log({
            event: 'ask',
            prompt: PROMPT_VERSION,
            locale,
            turns: request.messages.length,
            steps: steps.length,
            read: plan?.read ?? [],
            button: plan?.button,
            choices: plan?.ask?.choices.length ?? 0,
            ...usageOf(totalUsage),
            finishReason,
            ms: Date.now() - started,
          });
        },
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

      const asking = await result.steps.then(askingIn, () => undefined);
      if (asking) {
        writer.write({ type: 'text-start', id: 'question' });
        writer.write({ type: 'text-delta', id: 'question', delta: asking.question });
        writer.write({ type: 'text-end', id: 'question' });
      }

      const written = await Promise.all([result.finishReason, result.text]).then(
        ([reason, text]) => reason === 'stop' && text.trim() !== '',
        () => false
      );
      if (!written) suggesting?.drop();
      const followUps = written && suggesting ? await suggesting.take() : [];
      if (followUps.length) writer.write({ type: 'data-followUps', data: followUps });
      writer.write({ type: 'finish' });
    },
    onError: failed,
  });

  return createUIMessageStreamResponse({ stream, headers: { 'Cache-Control': 'no-store' } });
}
