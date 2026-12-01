import { asSchema, type UIMessageStreamWriter } from 'ai';
import { describe, expect, it, vi } from 'vitest';

import type { Message } from '@/lib/ask/protocol';
import { sampleCorpus } from '@/test/ask';

import { libraryOf } from '../knowledge/library';
import { planner, QUESTION_SHOWN, type Ask } from './plan';
import { followUpsFrom } from './suggest';

const recorder = () => {
  const write = vi.fn();
  return { write, writer: { write, merge: vi.fn(), onError: undefined } as unknown as UIMessageStreamWriter<Message> };
};

const run = <I, O>(tool: { execute?: (input: I, options: never) => O }, input: I) =>
  tool.execute!(input, { toolCallId: 'call', messages: [] } as never);

const library = libraryOf(sampleCorpus());

const plan = (writer: UIMessageStreamWriter<Message>, askedLast = false) => {
  const { tool } = planner({ library, writer, askedLast });
  return (input: { ask?: Ask | null; read?: string[]; button?: 'book' | 'resume' | 'none' }) =>
    run(tool, { ask: null, gist: 'an answer', read: [], button: 'none', ...input }) as Promise<string>;
};

describe('plan', () => {
  it('returns each document tagged, names its step and cites each one once', async () => {
    const { write, writer } = recorder();
    const read = plan(writer);
    const result = await read({ read: ['project:gitglow', 'post:shaders', 'project:gitglow'] });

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
  });

  it('reads only projects and articles, at most four, and ignores anything else it is handed', async () => {
    const { write, writer } = recorder();
    const result = await plan(writer)({ read: ['none', 'profile', 'faq:looking-for'] });
    expect(result).toMatch(/^Write your answer now/);
    expect(write).not.toHaveBeenCalled();
    const five = await plan(writer)({
      read: ['post:shaders', 'project:a', 'project:b', 'project:c', 'project:gitglow'],
    });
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
  it('writes the action part for a button, and none for "none"', async () => {
    const { write, writer } = recorder();
    await plan(writer)({ button: 'none' });
    await plan(writer)({ button: 'book' });
    expect(write.mock.calls.map(([part]) => part)).toEqual([{ type: 'data-action', data: 'book' }]);
  });
});

describe('a second plan call in the same answer', () => {
  it('changes nothing: the first plan holds, whether it answers or asks', async () => {
    const { write, writer } = recorder();
    const answering = plan(writer);
    await answering({ button: 'book' });
    const again = await answering({
      ask: { question: 'Which?', choices: ['For the web', 'For AI'] },
      button: 'resume',
    });
    expect(again).toBe('Write your answer now.');

    const asking = plan(writer);
    await asking({ ask: { question: 'Which?', choices: ['For the web', 'For AI'] } });
    await asking({ read: ['project:gitglow'], button: 'book' });
    expect(write.mock.calls.map(([part]) => part.type)).toEqual(['data-action', 'data-choices']);
  });
});

describe('the choices', () => {
  it('shows two to four distinct choices instead of reading or offering anything', async () => {
    const { write, writer } = recorder();
    const result = await plan(writer)({
      ask: {
        question: 'Which one?',
        choices: ['Pour le web ?', 'pour le web ?', 'For AI', ' ', 'For mobile', 'For XR', 'For games'],
      },
      read: ['project:gitglow'],
      button: 'book',
    });
    expect(result).toBe(QUESTION_SHOWN);
    expect(write.mock.calls.map(([part]) => part)).toEqual([
      { type: 'data-choices', data: ['Pour le web\u202f?', 'For AI', 'For mobile', 'For XR'] },
    ]);
  });

  it('keeps the short choices, and answers, told not to ask, when fewer than two or no question remain', async () => {
    const { write, writer } = recorder();
    const kept = await plan(writer)({
      ask: { question: 'Which?', choices: ['For the web', 'x'.repeat(81), 'For AI'] },
    });
    expect(kept).toBe(QUESTION_SHOWN);
    expect(write.mock.calls.map(([part]) => part)).toEqual([{ type: 'data-choices', data: ['For the web', 'For AI'] }]);

    write.mockClear();
    const unusable = [
      { question: 'Which?', choices: ['For the web'] },
      { question: ' ', choices: ['For the web', 'For AI'] },
      { question: 'Which?', choices: ['For the web', 'x'.repeat(81)] },
    ];
    for (const ask of unusable) {
      const result = await plan(writer)({ ask, read: ['project:gitglow'] });
      expect(result).toMatch(/^Do not ask them which they mean/);
      expect(result).toContain('<document id="project:gitglow"');
    }
    expect(write.mock.calls.map(([part]) => part.type)).not.toContain('data-choices');
  });

  it('never asks twice in a row: right after a question, it tells the model to answer and keeps the plan', async () => {
    const { write, writer } = recorder();
    const result = await plan(
      writer,
      true
    )({ ask: { question: 'Which?', choices: ['For the web', 'For AI'] }, button: 'book' });
    expect(result).toMatch(/^Do not ask them which they mean/);
    expect(result).toMatch(/Write your answer now\.$/);
    expect(write.mock.calls.map(([part]) => part)).toEqual([{ type: 'data-action', data: 'book' }]);
  });
});

describe('the plan’s schema', () => {
  it('reads a plan without a question back, or with a malformed one, as an answer', async () => {
    const { tool } = planner({ library, writer: recorder().writer, askedLast: false });
    const schema = asSchema(tool.inputSchema);
    for (const ask of [undefined, 'web', { question: 'Which?' }]) {
      const parsed = await schema.validate!({ read: [], gist: 'an answer', button: 'none', ask });
      expect(parsed).toEqual({ success: true, value: expect.objectContaining({ ask: null }) });
    }
  });
});

describe('followUpsFrom', () => {
  it('keeps three new questions, and binds French punctuation to its last word', () => {
    const questions = ['Quelle stack ?', 'quelle stack ?', 'Are you available?', ' ', 'Why?', 'How?', 'When?'];
    expect(followUpsFrom({ questions }, ['Are you available?'])).toEqual(['Quelle stack\u202f?', 'Why?', 'How?']);
    expect(followUpsFrom({ questions: 'none' }, [])).toEqual([]);
  });
});
