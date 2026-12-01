import { answer } from '@/lib/assistant/answer/answer';
import { askGuards, failureOf, refuse } from '@/lib/assistant/guard';
import { currentCorpus } from '@/lib/assistant/knowledge/current';
import { modelOf } from '@/lib/assistant/model';
import { parseAskRequest } from '@/lib/assistant/request';

export const maxDuration = 30;

const guards = askGuards('ask');

export async function POST(request: Request) {
  const failure = await failureOf(request, guards);
  if (failure) return refuse(failure);

  const parsed = parseAskRequest(await request.json().catch(() => undefined));
  if (!parsed.success) return refuse('invalid');

  const corpus = await currentCorpus().catch(() => undefined);
  if (!corpus) return refuse('unavailable');

  return answer({ request: parsed.data, corpus, model: modelOf(guards.env.ASK_MODEL), signal: request.signal });
}
