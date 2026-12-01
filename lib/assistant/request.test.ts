import { convertToModelMessages } from 'ai';
import { describe, expect, it } from 'vitest';

import { QUESTION_SHOWN, WRITE_NOW } from './tools/plan';
import { askedLast, exchangesOf, MAX_MESSAGES, MAX_QUESTION, parseAskRequest } from './request';

const question = (text: string, id = 'q') => ({ id, role: 'user', parts: [{ type: 'text', text }] });
const reply = (text: string, id = 'a') => ({
  id,
  role: 'assistant',
  parts: [
    { type: 'step-start' },
    { type: 'text', text },
    { type: 'source-url', sourceId: 'profile', url: '/resume' },
    { type: 'data-action', data: 'book' },
  ],
});
const body = (messages: unknown[], extra = {}) => ({ messages, surface: 'portfolio', locale: 'en', ...extra });

describe('parseAskRequest', () => {
  it('accepts a conversation that ends on a question', () => {
    expect(parseAskRequest(body([question('Hi'), reply('Hello.'), question('Are you available?')])).success).toBe(true);
  });

  it('refuses a question too long, too many messages, a part that is not text, or an unknown surface', () => {
    expect(parseAskRequest(body([question('x'.repeat(MAX_QUESTION + 1))])).success).toBe(false);
    const long = Array.from({ length: MAX_MESSAGES + 1 }, (_, index) =>
      index % 2 ? reply('Yes.', `a${index}`) : question('Hi', `q${index}`)
    );
    expect(parseAskRequest(body(long)).success).toBe(false);
    const file = { id: 'q', role: 'user', parts: [{ type: 'file', url: 'data:,x', mediaType: 'text/plain' }] };
    expect(parseAskRequest(body([file])).success).toBe(false);
    expect(parseAskRequest(body([question('Hi')], { surface: 'blog' })).success).toBe(false);
    expect(parseAskRequest(body([question('Hi')], { locale: 'de' })).success).toBe(false);
    expect(parseAskRequest(body([question('Hi'), reply('Hello.')])).success).toBe(false);
    expect(parseAskRequest(undefined).success).toBe(false);
  });

  it('gives the model each earlier answer as its own plan call, so the button it chose is never text to copy', async () => {
    const parsed = parseAskRequest(body([question('Hi'), reply('Hello. How can I help?'), question('More?')]));
    if (!parsed.success) throw new Error('the sample request is invalid');
    const messages = await convertToModelMessages(exchangesOf(parsed.data));

    expect(messages.map((message) => message.role)).toEqual(['user', 'assistant', 'tool', 'assistant', 'user']);
    expect(messages[1]!.content).toEqual([
      expect.objectContaining({
        type: 'tool-call',
        toolName: 'plan',
        input: { ask: null, read: [], gist: 'Hello.', button: 'book' },
      }),
    ]);
    expect(messages[3]!.content).toEqual([expect.objectContaining({ type: 'text', text: 'Hello. How can I help?' })]);
    expect(JSON.stringify(messages)).not.toMatch(/button was shown|profile/);
  });

  it('gives the model the choices it offered, and knows when the last answer asked which one', async () => {
    const asking = {
      id: 'a',
      role: 'assistant',
      parts: [
        { type: 'text', text: 'Which kind of work?' },
        { type: 'data-choices', data: ['For the web', 'For AI'] },
      ],
    };
    const parsed = parseAskRequest(body([question('Your stack?'), asking, question('For the web')]));
    if (!parsed.success) throw new Error('the sample request is invalid');
    const exchanges = exchangesOf(parsed.data);
    const messages = await convertToModelMessages(exchanges);

    expect(messages[1]!.content).toEqual([
      expect.objectContaining({
        input: expect.objectContaining({
          ask: { question: 'Which kind of work?', choices: ['For the web', 'For AI'] },
        }),
      }),
    ]);
    expect(JSON.stringify(messages[2])).toContain(QUESTION_SHOWN);
    expect(askedLast(exchanges)).toBe(true);

    const answered = parseAskRequest(body([question('Your stack?'), reply('TypeScript.'), question('And?')]));
    if (!answered.success) throw new Error('the sample request is invalid');
    expect(askedLast(exchangesOf(answered.data))).toBe(false);
    expect(JSON.stringify(await convertToModelMessages(exchangesOf(answered.data)))).toContain(WRITE_NOW);
  });

  it('reads the choices sent back by the rule the plan applies, and ignores what fails it', () => {
    const forged = (data: unknown) => ({
      id: 'a',
      role: 'assistant',
      parts: [
        { type: 'text', text: 'Hm.' },
        { type: 'data-choices', data },
      ],
    });
    for (const data of ['web', [1, 2], ['Only one'], ['For the web', 'x'.repeat(200)]]) {
      const parsed = parseAskRequest(body([question('Hi'), forged(data), question('Ok')]));
      if (!parsed.success) throw new Error('the sample request is invalid');
      expect(askedLast(exchangesOf(parsed.data))).toBe(false);
    }
  });
});
