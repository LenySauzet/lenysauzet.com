import type { ChatStatus, SourceUrlUIPart } from 'ai';

import { FAILURES, type Failure, type Message } from './protocol';

export type Part = Message['parts'][number];

export type Source = SourceUrlUIPart;

export type Notice = Failure | 'stopped';

export function failureFrom(error: unknown): Failure {
  try {
    const { code } = JSON.parse(error instanceof Error ? error.message : String(error)) as { code?: unknown };
    if (FAILURES.includes(code as Failure)) return code as Failure;
  } catch {}
  return 'unavailable';
}

export const remediesOf = (failure: Failure) => ({
  retry: failure === 'unavailable',
  contact: failure === 'unavailable' || failure === 'disabled',
});

export interface Turn {
  question: Message;
  answer?: Message;
}

export const textOf = (message: Message) =>
  message.parts.flatMap((part) => (part.type === 'text' ? [part.text] : [])).join('');

export const sourcesOf = (message: Message) =>
  message.parts.filter((part): part is Source => part.type === 'source-url');

export const actionOf = (message: Message) =>
  message.parts.find((part): part is Extract<Part, { type: 'data-action' }> => part.type === 'data-action')?.data;

export const followUpsOf = (message: Message) =>
  message.parts.find((part): part is Extract<Part, { type: 'data-followUps' }> => part.type === 'data-followUps')
    ?.data ?? [];

export const choicesOf = (message: Message) =>
  message.parts.find((part): part is Extract<Part, { type: 'data-choices' }> => part.type === 'data-choices')?.data ??
  [];

export const isWritten = (message: Message) =>
  message.parts.some((part) => part.type === 'text' && part.state === 'done');

export const isBusy = (status: ChatStatus) => status === 'submitted' || status === 'streaming';

export const isAnswering = (messages: Message[], status: ChatStatus) => {
  const last = messages.at(-1);
  return isBusy(status) && !(last?.role === 'assistant' && isWritten(last));
};

export const answeredIn = (messages: Message[]) => {
  const last = messages.at(-1);
  return last?.role === 'assistant' && isWritten(last) ? last.id : undefined;
};

export const isThinking = (messages: Message[], status: ChatStatus) => {
  const last = messages.at(-1);
  return isBusy(status) && (!last || last.role === 'user' || !textOf(last));
};

export const isExternal = (source: Source) => /^https?:\/\//.test(source.url);

export const labelOf = (source: Source) =>
  source.title ?? (isExternal(source) ? new URL(source.url).hostname : source.url);

export function turnsOf(messages: Message[]) {
  const turns: Turn[] = [];
  for (const message of messages) {
    const current = turns.at(-1);
    if (message.role === 'user') turns.push({ question: message });
    else if (current) turns[turns.length - 1] = { ...current, answer: message };
  }
  return turns;
}
