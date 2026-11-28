import { describe, expect, it } from 'vitest';

import { currentCorpus } from '@/lib/assistant/corpus';
import { urlOf } from '@/lib/assistant/tools/read';

import { Github01Icon, LinkSquare01Icon, Mail01Icon } from '@hugeicons/core-free-icons';

import { isTrustedLink, linkIconOf, LINKS } from './links';

describe('isTrustedLink', () => {
  it('trusts every link the assistant is given', async () => {
    const corpus = await currentCorpus();
    const given = [
      ...LINKS.map((link) => link.url),
      ...corpus.stories.map(urlOf),
      ...corpus.blog.posts.map((post) => post.url),
    ];
    expect(given.filter((url) => !isTrustedLink(url))).toEqual([]);
  });

  it('refuses any other address, scheme or account', () => {
    for (const href of [
      undefined,
      'https://evil.test',
      'https://lenysauzet.com.evil.test/',
      'http://lenysauzet.com',
      'javascript:alert(1)',
      'mailto:someone@evil.test',
      'https://github.com/someone-else',
      'https://github.com/LenySauzetX',
      'https://www.linkedin.com/in/someone/',
    ]) {
      expect(isTrustedLink(href), href).toBe(false);
    }
  });

  it('trusts a page under a trusted account', () => {
    expect(isTrustedLink('https://github.com/LenySauzet/gitglow')).toBe(true);
    expect(isTrustedLink('https://blog.lenysauzet.com/posts/shaders')).toBe(true);
  });
});

describe('linkIconOf', () => {
  it('marks where a link leads, and nothing for the site itself', () => {
    expect(linkIconOf('mailto:contact@lenysauzet.com')).toBe(Mail01Icon);
    expect(linkIconOf('https://github.com/LenySauzet/gitglow')).toBe(Github01Icon);
    expect(linkIconOf('https://my-quest-eight.vercel.app')).toBe(LinkSquare01Icon);
    expect(linkIconOf('https://blog.lenysauzet.com/posts/shaders')).toBeUndefined();
  });
});
