import { tool } from 'ai';
import { z } from 'zod';

import { bindPunctuation } from '../typography';

const MAX_FOLLOW_UPS = 3;

const suggestInput = z.object({
  questions: z
    .array(z.string())
    .describe(
      'Up to three questions the visitor could ask you next, under eight words each, addressed to you as they would type them ("What was the hardest part?"), never about Lény in the third person, and in the language of their last question even when the page is in another (in French, always with "vous"). Each is answered by your knowledge and asks for something the conversation has not given yet. After an overview, each opens a different subject; otherwise most go deeper into the subject at hand, one at most opens a neighbouring one. After a refusal, they lead back to your work.'
    ),
});

export const suggestTool = tool({
  description: 'After your answer is written, suggest the questions the visitor could ask next.',
  inputSchema: suggestInput,
  execute: async () => 'They will show under your answer.',
});

const normal = (question: string) => question.trim().toLocaleLowerCase();

export function followUpsFrom(input: unknown, asked: string[]) {
  const parsed = suggestInput.safeParse(input);
  if (!parsed.success) return [];
  const seen = new Set(asked.map(normal));
  return parsed.data.questions
    .map((question) => bindPunctuation(question.trim()))
    .filter((question) => {
      const key = normal(question);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_FOLLOW_UPS);
}
