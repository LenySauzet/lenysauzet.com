import siteConfig from '@/config/site';
import type { Step } from '@/lib/ask/protocol';

import type { Corpus } from './corpus';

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

export const attribute = (value: string) => value.replaceAll('"', '&quot;');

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

export const asDocument = ({ id, title, url, content }: Document) =>
  `<document id="${id}" title="${attribute(title)}"${url ? ` url="${attribute(url)}"` : ''}>\n${content}\n</document>`;
