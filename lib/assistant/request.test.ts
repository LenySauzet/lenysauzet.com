import { convertToModelMessages } from 'ai';
import { describe, expect, it } from 'vitest';

import { exchangesOf, MAX_MESSAGES, MAX_QUESTION, parseAskRequest } from './request';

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
      expect.objectContaining({ type: 'tool-call', toolName: 'plan', input: { read: [], gist: 'Hello.', button: 'book' } }),
    ]);
    expect(messages[3]!.content).toEqual([expect.objectContaining({ type: 'text', text: 'Hello. How can I help?' })]);
    expect(JSON.stringify(messages)).not.toMatch(/button was shown|profile/);
  });
});
