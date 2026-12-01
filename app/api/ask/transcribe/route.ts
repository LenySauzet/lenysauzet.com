import { dictate } from '@/lib/assistant/dictation/dictate';
import { audioOf } from '@/lib/assistant/dictation/request';
import { askGuards, failureOf, refuse } from '@/lib/assistant/guard';
import { currentCorpus } from '@/lib/assistant/knowledge/current';
import { modelOf } from '@/lib/assistant/model';

export const maxDuration = 30;

const guards = askGuards('dictation');

export async function POST(request: Request) {
  const failure = await failureOf(request, guards);
  if (failure) return refuse(failure);

  const audio = await audioOf(await request.formData().catch(() => undefined));
  if (!audio) return refuse('invalid');

  const corpus = await currentCorpus().catch(() => undefined);
  if (!corpus) return refuse('unavailable');

  const text = await dictate({ audio, corpus, model: modelOf(guards.env.ASK_MODEL), signal: request.signal }).catch(
    () => undefined
  );
  if (text === undefined) return refuse('unavailable');
  return Response.json({ text }, { headers: { 'Cache-Control': 'no-store' } });
}
