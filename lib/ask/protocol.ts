import type { UIMessage } from 'ai';

export const ACTIONS = ['book', 'resume'] as const;

export type Action = (typeof ACTIONS)[number];

export type Step = 'projects' | 'posts';

export const FAILURES = ['disabled', 'rate-limited', 'unavailable', 'invalid'] as const;

export type Failure = (typeof FAILURES)[number];

export type AskData = { action: Action; status: Step; choices: string[]; followUps: string[] };

export type AskMetadata = { thought: number };

export type Message = UIMessage<AskMetadata, AskData>;
