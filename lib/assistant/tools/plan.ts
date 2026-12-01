import { tool, type UIMessageStreamWriter } from 'ai';
import { z } from 'zod';

import { ACTIONS, type Message } from '@/lib/ask/protocol';

import type { Library } from '../knowledge/library';
import { bindPunctuation } from '../typography';
import { distinct } from './distinct';
import { readerOf } from './reader';

const DOCUMENT = /^(project|post):/;
const MAX_READS = 4;
const MAX_CHOICES = 4;
const MAX_CHOICE_LENGTH = 80;
export const WRITE_NOW = 'Write your answer now.';
export const QUESTION_SHOWN = 'Your question shows with its choices under it.';
const ASK_DECLINED =
  'Do not ask them which they mean: answer the reading their last reply points to, or the most likely one.';
const AS_REMEMBERED =
  'What you just read is what you remember of your own work: write your answer now from it and from everything else you know, and when it does not say something, that is simply something you have not documented here.';

const documentsOf = (ids: string[]) => ids.filter((id) => DOCUMENT.test(id)).slice(0, MAX_READS);

const askInput = z.object({
  question: z.string().describe('One short question asking which they mean, in the language of theirs.'),
  choices: z
    .array(z.string())
    .describe(
      'Two to four short replies they could pick, one per kind of work your knowledge answers differently, in that language ("For the web", "For AI").'
    ),
});

export type Ask = z.infer<typeof askInput>;

export function choicesFrom(offered: unknown) {
  const parsed = z.array(z.string()).safeParse(offered);
  const short = parsed.success ? parsed.data.filter((choice) => choice.length <= MAX_CHOICE_LENGTH) : [];
  const choices = distinct(short, MAX_CHOICES);
  return choices.length >= 2 ? choices : [];
}

const askOf = (ask: Ask | null): Ask | undefined => {
  if (!ask) return undefined;
  const question = bindPunctuation(ask.question.trim());
  const choices = choicesFrom(ask.choices);
  return question && choices.length ? { question, choices } : undefined;
};

const planInput = z.object({
  read: z
    .array(z.string())
    .describe(
      'The projects ("project:…") and articles ("post:…") your answer is about or will name, up to four, including one named earlier in the conversation. Read them even when the summary seems enough: the details are only in the document, and it shows as a source. Empty when your answer names no project or article, and always empty for a question about you or your work as a whole (what you have built, what you do, what you build in your free time), which your answer on what you build covers; never the profile or the FAQ, which are complete.'
    ),
  gist: z.string().describe('One short sentence: what your answer will say.'),
  ask: askInput
    .nullable()
    .catch(null)
    .describe(
      'Almost always null: you answer as your gist says, and one short answer covers readings that differ. Only when it cannot, because the question asks for your one favourite or default (your go-to, what you prefer, what you would pick), which your knowledge answers differently for several kinds of work, and names none of them: the question you ask instead of answering, with one choice per kind; you then read nothing and show no button. A question that names its kind of work, that a list or a summary answers, or that follows your own question back is answered.'
    ),
  button: z
    .enum([...ACTIONS, 'none'])
    .describe(
      'The one button shown under your answer, when it is the natural next step. "book" (two buttons: the visitor books a call with you or emails you) when they want to hire, work with, contact or talk to you; ask about availability, salary or rates; ask whether you fit something (a team, a manager, a role, a place, a contract, a skill you have not documented); when you cannot answer from your knowledge; and whenever your answer points to talking with you. Curiosity about a project or an article is not a reason: the follow-up questions take it further. "resume" when they ask for an overview of your experience, education or background. "none" otherwise, and when the same button was shown under your previous answer and this one does not point to it again. Your text may point to the button in a few words, with the visitor as the one who acts, both ways named and the email written out as a link, unless an earlier answer already gave it ("you can book a short call with me below, or write to me at [contact@lenysauzet.com](mailto:contact@lenysauzet.com)"), never as a link, and never mentions one you did not choose.'
    ),
});

export type PlanInput = z.infer<typeof planInput>;

function decide({ ask, read, button }: PlanInput, askedLast: boolean) {
  const asking = askOf(ask);
  if (asking && !askedLast) return { ask: asking, read: [], button: 'none' as const, askDeclined: false };
  return { ask: undefined, read: documentsOf(read), button, askDeclined: ask !== null };
}

type Decision = ReturnType<typeof decide>;

interface PlanContext {
  library: Library;
  writer: UIMessageStreamWriter<Message>;
  askedLast: boolean;
}

export function planner({ library, writer, askedLast }: PlanContext) {
  const read = readerOf(library, writer);
  let decision: Decision | undefined;
  const plan = tool({
    description:
      'Prepare your answer before writing it: what to read, what it will say, whether to ask which one they mean instead, and which button to show.',
    inputSchema: planInput,
    execute: async (input) => {
      if (decision) return WRITE_NOW;
      decision = decide(input, askedLast);
      if (decision.ask) {
        writer.write({ type: 'data-choices', data: decision.ask.choices });
        return QUESTION_SHOWN;
      }
      if (decision.button !== 'none') writer.write({ type: 'data-action', data: decision.button });
      const answer = decision.read.length ? `${read(decision.read)}\n\n${AS_REMEMBERED}` : WRITE_NOW;
      return decision.askDeclined ? `${ASK_DECLINED}\n\n${answer}` : answer;
    },
  });
  return { tool: plan, decision: () => decision };
}
