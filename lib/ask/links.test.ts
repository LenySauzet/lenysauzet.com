import { describe, expect, it } from 'vitest';

import { currentCorpus } from '@/lib/assistant/knowledge/current';
import { urlOf } from '@/lib/assistant/knowledge/library';

import { isTrustedLink, LINKS } from './links';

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

