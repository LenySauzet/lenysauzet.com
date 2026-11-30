import { tool, type UIMessageStreamWriter } from 'ai';
import { z } from 'zod';

import { ACTIONS, type Message } from '@/lib/ask/protocol';

import { asDocument, attribute, type Library } from '../knowledge/library';

const DOCUMENT = /^(project|post):/;
const MAX_READS = 4;
export const WRITE_NOW = 'Write your answer now.';
const AS_REMEMBERED =
  'What you just read is what you remember of your own work: write your answer now from it and from everything else you know, and when it does not say something, that is simply something you have not documented here.';

export const documentsOf = (ids: string[]) => ids.filter((id) => DOCUMENT.test(id)).slice(0, MAX_READS);

export const planInput = z.object({
  read: z
    .array(z.string())
    .describe(
      'The projects ("project:…") and articles ("post:…") your answer is about or will name, up to four, including one named earlier in the conversation. Read them even when the summary seems enough: the details are only in the document, and it shows as a source. Empty when your answer names no project or article, and always empty for a question about you or your work as a whole (what you have built, what you do, what you build in your free time), which your answer on what you build covers; never the profile or the FAQ, which are complete.'
    ),
  gist: z.string().describe('One short sentence: what your answer will say.'),
  button: z
    .enum([...ACTIONS, 'none'])
    .describe(
      'The one button shown under your answer, when it is the natural next step. "book" (two buttons: the visitor books a call with you or emails you) when they want to hire, work with, contact or talk to you; ask about availability, salary or rates; ask whether you fit something (a team, a manager, a role, a place, a contract, a skill you have not documented); when you cannot answer from your knowledge; and whenever your answer points to talking with you. Curiosity about a project or an article is not a reason: the follow-up questions take it further. "resume" when they ask for an overview of your experience, education or background. "none" otherwise, and when the same button was shown under your previous answer and this one does not point to it again. Your text may point to the button in a few words, with the visitor as the one who acts, both ways named and the email written out as a link, unless an earlier answer already gave it ("you can book a short call with me below, or write to me at [contact@lenysauzet.com](mailto:contact@lenysauzet.com)"), never as a link, and never mentions one you did not choose.'
    ),
});

export type PlanInput = z.infer<typeof planInput>;

function readerOf(library: Library, writer: UIMessageStreamWriter<Message>) {
  const cited = new Set<string>();
  return (ids: string[]) => {
    const found = ids.map((id) => library.find(id));
    const first = found.find((document) => document !== undefined);
    if (first) writer.write({ type: 'data-status', data: first.step, transient: true });
    for (const document of found) {
      if (!document?.url || cited.has(document.id)) continue;
      cited.add(document.id);
      writer.write({ type: 'source-url', sourceId: document.id, url: document.url, title: document.title });
    }
    return ids
      .map((id, index) => {
        const document = found[index];
        return document ? asDocument(document) : `<missing id="${attribute(id)}">No document has this id.</missing>`;
      })
      .join('\n\n');
  };
}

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
      return documents.length ? `${read(documents)}\n\n${AS_REMEMBERED}` : WRITE_NOW;
    },
  });
}
