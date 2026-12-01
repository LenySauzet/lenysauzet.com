import type { UIMessageStreamWriter } from 'ai';

import type { Message } from '@/lib/ask/protocol';

import { asDocument, attribute, type Library } from '../knowledge/library';

export function readerOf(library: Library, writer: UIMessageStreamWriter<Message>) {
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
