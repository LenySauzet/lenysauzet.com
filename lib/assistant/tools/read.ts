import type { UIMessageStreamWriter } from 'ai';

import siteConfig from '@/config/site';
import type { Message, Step } from '@/lib/ask/conversation';

import type { Corpus } from '../knowledge/corpus';

export interface Document {
  id: string;
  title: string;
  url?: string;
  step: Step;
  content: string;
}

export interface Library {
  find: (id: string) => Document | undefined;
}

export const urlOf = (story: Corpus['stories'][number]) => story.app ?? story.repo ?? siteConfig.url;

export function libraryOf(corpus: Corpus): Library {
  const documents = new Map<string, Document>();
  for (const story of corpus.stories) {
    documents.set(story.id, {
      id: story.id,
      title: story.title,
      url: urlOf(story),
      step: 'projects',
      content: [
        `Year: ${story.year} · Status: ${story.status} · My role: ${story.role} · Stack: ${story.stack.join(', ')}`,
        story.summary,
        story.body,
      ].join('\n\n'),
    });
  }
  for (const post of corpus.blog.posts) {
    documents.set(post.id, { id: post.id, title: post.title, url: post.url, step: 'posts', content: post.body });
  }
  return { find: (id) => documents.get(id) };
}

const escape = (value: string) => value.replaceAll('"', '&quot;');

export const asDocument = ({ id, title, url, content }: Document) =>
  `<document id="${id}" title="${escape(title)}"${url ? ` url="${escape(url)}"` : ''}>\n${content}\n</document>`;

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
          return document ? asDocument(document) : `<missing id="${escape(id)}">No document has this id.</missing>`;
        })
        .join('\n\n');
  };
}
