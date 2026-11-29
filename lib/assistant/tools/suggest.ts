import { tool } from 'ai';
import { z } from 'zod';

const MAX_FOLLOW_UPS = 3;

export const suggestInput = z.object({
  questions: z
    .array(z.string())
    .describe(
      'Up to three questions the visitor could ask you next, short like "Quelle stack avez-vous utilisée ?": under eight words, as the visitor would ask them, in their language, and in French always with "vous", never "tu". Each one is answered by your knowledge and was not already asked or answered. Most go deeper into what was just discussed; one at most opens a neighbouring subject. After a refusal, they lead back to your work.'
    ),
});

export const suggestTool = tool({
  description: 'After your answer is written, suggest the questions the visitor could ask next.',
  inputSchema: suggestInput,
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
