import { tool } from 'ai';
import { z } from 'zod';

const MAX_FOLLOW_UPS = 3;

const suggestInput = z.object({
  questions: z
    .array(z.string())
    .describe(
      'Up to three questions the visitor could ask you next, under eight words each, written as the visitor would ask them and in the language of their last question, even when the page is in another (in French, always with "vous", even if the visitor says "tu"). Each one is answered by your knowledge and asks for something the conversation has not given yet. After an overview, each opens a different subject from it; otherwise most go deeper into the subject at hand, and one at most opens a neighbouring one. After a refusal, they lead back to your work.'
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
    .map((question) => question.trim().replace(/\s+([?!:;])/g, '\u202f$1'))
    .filter((question) => {
      const key = normal(question);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_FOLLOW_UPS);
}
