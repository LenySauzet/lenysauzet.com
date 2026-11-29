import { tool, type UIMessageStreamWriter } from 'ai';
import { z } from 'zod';

import type { Message } from '@/lib/ask/conversation';

import { readerOf, type Library } from './read';

const DOCUMENT = /^(project|post):/;
const MAX_READS = 3;
export const WRITE_NOW = 'Write your answer now.';

export const documentsOf = (ids: string[]) => ids.filter((id) => DOCUMENT.test(id)).slice(0, MAX_READS);

export const planInput = z.object({
  read: z
    .array(z.string())
    .describe(
      'The ids of the projects ("project:…") or articles ("post:…") the question is about, up to three, including one named earlier in the conversation. Always read them: your knowledge only holds their summaries, and what was hard, how it was built or what it explains is only in the document. An empty list only when no project or article is concerned. Never list the profile or the FAQ, which are complete.'
    ),
  gist: z.string().describe('One short sentence: what your answer will say.'),
  button: z
    .enum(['book', 'resume', 'none'])
    .describe(
      '"book" whenever your answer points to talking with Lény in any form, or the visitor wants to hire, contact or work with him; "resume" for an overview of his background; otherwise "none".'
    ),
});

export type PlanInput = z.infer<typeof planInput>;

export function planTool(library: Library, writer: UIMessageStreamWriter<Message>) {
  const read = readerOf(library, writer);
  let shown = false;
  return tool({
    description: 'Prepare your answer before writing it: what it will say, what to read, and which button to show.',
    inputSchema: planInput,
    execute: async ({ read: ids, button }) => {
      if (button !== 'none' && !shown) {
        shown = true;
        writer.write({ type: 'data-action', data: button });
      }
      const documents = documentsOf(ids);
      return documents.length ? `${read(documents)}\n\n${WRITE_NOW}` : WRITE_NOW;
    },
  });
}
