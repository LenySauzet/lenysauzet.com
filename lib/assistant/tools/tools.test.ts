import type { UIMessageStreamWriter } from 'ai';
import { describe, expect, it, vi } from 'vitest';

import type { Message } from '@/lib/ask/protocol';
import { sampleCorpus } from '@/test/ask';

import { libraryOf } from '../knowledge/library';
import { planTool } from './plan';
import { followUpsFrom } from './suggest';

const recorder = () => {
  const write = vi.fn();
  return { write, writer: { write, merge: vi.fn(), onError: undefined } as unknown as UIMessageStreamWriter<Message> };
};

const run = <I, O>(tool: { execute?: (input: I, options: never) => O }, input: I) =>
  tool.execute!(input, { toolCallId: 'call', messages: [] } as never);

const library = libraryOf(sampleCorpus());

const plan = (writer: UIMessageStreamWriter<Message>) => {
  const tool = planTool(library, writer);
  return (input: { read?: string[]; button?: 'book' | 'resume' | 'none' }) =>
    run(tool, { gist: 'an answer', read: [], button: 'none', ...input }) as Promise<string>;
};

describe('plan', () => {
  it('returns each document tagged, names its step and cites each one once', async () => {
    const { write, writer } = recorder();
    const read = plan(writer);
    const result = await read({ read: ['project:gitglow', 'post:shaders'] });

    expect(result).toContain('<document id="project:gitglow" title="GitGlow" url="https://gitglow.lenysauzet.com">');
    expect(result).toContain('A README is judged by its cover.');
    expect(result).toContain('<document id="post:shaders"');
    expect(write.mock.calls.map(([part]) => part)).toEqual([
      { type: 'data-status', data: 'projects', transient: true },
      { type: 'source-url', sourceId: 'project:gitglow', url: 'https://gitglow.lenysauzet.com', title: 'GitGlow' },
      {
        type: 'source-url',
        sourceId: 'post:shaders',
        url: 'https://blog.lenysauzet.com/posts/shaders',
        title: 'Shaders',
      },
    ]);

    write.mockClear();
    await read({ read: ['project:gitglow'] });
    expect(write.mock.calls.filter(([part]) => part.type === 'source-url')).toEqual([]);
  });

  it('reads only projects and articles, at most four, and ignores anything else it is handed', async () => {
    const { write, writer } = recorder();
    const result = await plan(writer)({ read: ['none', 'profile', 'faq:looking-for'] });
    expect(result).toMatch(/^Write your answer now/);
    expect(write).not.toHaveBeenCalled();
    const five = await plan(writer)({ read: ['post:shaders', 'project:a', 'project:b', 'project:c', 'project:gitglow'] });
    expect(five).not.toContain('project:gitglow');
  });

  it('tells the model an id does not exist, without throwing or citing it', async () => {
    const { write, writer } = recorder();
    const result = await plan(writer)({ read: ['project:nope'] });
    expect(result).toContain('<missing id="project:nope">No document has this id.</missing>');
    expect(write).not.toHaveBeenCalled();
  });
});

describe('the button', () => {
  it('writes the action part once per answer, and none for "none"', async () => {
    const { write, writer } = recorder();
    const choose = plan(writer);
    await choose({ button: 'none' });
    await choose({ button: 'book' });
    await choose({ button: 'resume' });
    expect(write.mock.calls.map(([part]) => part)).toEqual([{ type: 'data-action', data: 'book' }]);
  });

});

describe('followUpsFrom', () => {
  it('keeps three new questions, and binds French punctuation to its last word', () => {
    const questions = ['Quelle stack ?', 'quelle stack ?', 'Are you available?', ' ', 'Why?', 'How?', 'When?'];
    expect(followUpsFrom({ questions }, ['Are you available?'])).toEqual(['Quelle stack\u202f?', 'Why?', 'How?']);
    expect(followUpsFrom({ questions: 'none' }, [])).toEqual([]);
  });
});
