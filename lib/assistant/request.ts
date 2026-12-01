import { z } from 'zod';

import { ACTIONS, type Action } from '@/lib/ask/protocol';

import { ASKED, MAX_CHOICES, WRITE_NOW, type PlanInput } from './tools/plan';

export const MAX_MESSAGES = 20;
export const MAX_QUESTION = 500;
const MAX_ANSWER = 4000;
const MAX_CHOICE = 80;

const textPart = (max: number) => z.object({ type: z.literal('text'), text: z.string().trim().min(1).max(max) });

const userMessage = z.object({
  id: z.string().max(100),
  role: z.literal('user'),
  parts: z.array(textPart(MAX_QUESTION)).length(1),
});

const assistantMessage = z.object({
  id: z.string().max(100),
  role: z.literal('assistant'),
  parts: z.array(z.looseObject({ type: z.string() })).max(40),
});

const askRequestSchema = z.object({
  messages: z
    .array(z.discriminatedUnion('role', [userMessage, assistantMessage]))
    .min(1)
    .max(MAX_MESSAGES)
    .refine((messages) => messages.at(-1)?.role === 'user', 'the last message is a question'),
  surface: z.enum(['portfolio']),
  locale: z.enum(['en', 'fr']),
});

export type AskRequest = z.infer<typeof askRequestSchema>;

type Said = { type: 'text'; text: string };

type Planned = { type: 'tool-plan'; toolCallId: string; state: 'output-available'; input: PlanInput; output: string };

type Exchange =
  | { role: 'user'; parts: [Said] }
  | { role: 'assistant'; parts: [Planned, { type: 'step-start' }, Said] };

const isAction = (value: unknown): value is Action => ACTIONS.includes(value as Action);

const offered = z.array(z.string().max(MAX_CHOICE)).max(MAX_CHOICES).catch([]);

const firstSentence = (text: string) => text.split(/(?<=[.!?])\s/)[0]!;

export const exchangesOf = (request: AskRequest): Exchange[] =>
  request.messages.flatMap((message, index): Exchange[] => {
    const text = message.parts
      .flatMap((part) => (part.type === 'text' && typeof part.text === 'string' ? [part.text] : []))
      .join('')
      .slice(0, MAX_ANSWER);
    if (!text) return [];
    if (message.role === 'user') return [{ role: 'user', parts: [{ type: 'text', text }] }];
    const button = message.parts.find((part) => part.type === 'data-action' && isAction(part.data))?.data;
    const choices = offered.parse(message.parts.find((part) => part.type === 'data-choices')?.data);
    const input: PlanInput = {
      ask: choices.length ? { question: text, choices } : null,
      read: [],
      gist: firstSentence(text),
      button: isAction(button) ? button : 'none',
    };
    const output = choices.length ? ASKED : WRITE_NOW;
    return [
      {
        role: 'assistant',
        parts: [
          { type: 'tool-plan', toolCallId: `plan-${index}`, state: 'output-available', input, output },
          { type: 'step-start' },
          { type: 'text', text },
        ],
      },
    ];
  });

export const askedLast = (exchanges: Exchange[]) => {
  const last = exchanges.findLast((exchange) => exchange.role === 'assistant');
  return last?.role === 'assistant' && last.parts[0].input.ask !== null;
};

export const parseAskRequest = (body: unknown) => askRequestSchema.safeParse(body);
