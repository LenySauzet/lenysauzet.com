import { fireEvent, render, screen } from '@testing-library/react';
import type { ChatStatus } from 'ai';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { Notice } from '@/lib/ask/conversation';
import type { Message } from '@/lib/ask/protocol';
import { InEnglish } from '@/test/intl';

import { Conversation } from './Conversation';

const question: Message = { id: 'q', role: 'user', parts: [{ type: 'text', text: 'Are you available?' }] };

const show = (messages: Message[], status: ChatStatus, onRetry = vi.fn(), notice?: Notice, onAsk = vi.fn()) => {
  render(
    <Conversation
      messages={messages}
      status={status}
      notices={notice ? { [question.id]: notice } : {}}
      avatarRef={createRef()}
      onRestart={vi.fn()}
      onRetry={onRetry}
      onAsk={onAsk}
      onClose={vi.fn()}
    />,
    { wrapper: InEnglish }
  );
  return onRetry;
};

describe('Conversation', () => {
  it('links only trusted addresses, and leaves any other as plain text', () => {
    const reply: Message = {
      id: 'a',
      role: 'assistant',
      parts: [
        {
          type: 'text',
          text: 'Write to [contact@lenysauzet.com](mailto:contact@lenysauzet.com) or see [this page](https://evil.test/x).',
        },
      ],
    };
    show([question, reply], 'ready');
    expect(screen.getByRole('link', { name: 'contact@lenysauzet.com' })).toHaveAttribute(
      'href',
      'mailto:contact@lenysauzet.com'
    );
    expect(screen.queryByRole('link', { name: 'this page' })).toBeNull();
    expect(screen.getAllByText(/this page/).length).toBeGreaterThan(0);
  });

  it('suggests follow-ups under the latest answer only, as soon as its text is written, and asks the one chosen', () => {
    const reply = (id: string, followUps: string[]): Message => ({
      id,
      role: 'assistant',
      parts: [
        { type: 'text', text: 'Yes, right away.', state: 'done' },
        { type: 'data-followUps', data: followUps },
      ],
    });
    const later: Message = { id: 'q2', role: 'user', parts: [{ type: 'text', text: 'Which stack?' }] };
    const onAsk = vi.fn();
    show(
      [question, reply('a', ['Old one?']), later, reply('b', ['Which stack?', 'What was hard?'])],
      'streaming',
      vi.fn(),
      undefined,
      onAsk
    );

    const list = screen.getByRole('list', { name: 'Suggested questions' });
    expect(screen.queryByRole('button', { name: 'Old one?' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'What was hard?' }));
    expect(onAsk).toHaveBeenCalledWith('What was hard?');
    expect(list.querySelectorAll('li')).toHaveLength(2);
  });

  it('offers the choices under a question back, in place of follow-ups and of the answer’s actions', () => {
    const asking: Message = {
      id: 'a',
      role: 'assistant',
      parts: [
        { type: 'text', text: 'Which kind of work?', state: 'done' },
        { type: 'data-choices', data: ['For the web', 'For AI'] },
        { type: 'data-followUps', data: ['What was hard?'] },
      ],
    };
    const onAsk = vi.fn();
    show([question, asking], 'ready', vi.fn(), undefined, onAsk);

    expect(screen.getByRole('list', { name: 'Possible answers' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Suggested questions' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Copy answer' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'For AI' }));
    expect(onAsk).toHaveBeenCalledWith('For AI');
  });

  const askingBack = (id: string, state: 'streaming' | 'done'): Message => ({
    id,
    role: 'assistant',
    parts: [
      { type: 'text', text: 'Which kind of work?', state },
      { type: 'data-choices', data: ['For the web', 'For AI'] },
    ],
  });

  it('offers no choice while the question back is still being written', () => {
    show([question, askingBack('a', 'streaming')], 'streaming');
    expect(screen.queryByRole('list', { name: 'Possible answers' })).toBeNull();
  });

  it('offers the choices under the latest answer only', () => {
    const picked: Message = { id: 'q2', role: 'user', parts: [{ type: 'text', text: 'For AI' }] };
    const answered: Message = {
      id: 'b',
      role: 'assistant',
      parts: [{ type: 'text', text: 'Python, mostly.', state: 'done' }],
    };
    show([question, askingBack('a', 'done'), picked, answered], 'ready');
    expect(screen.queryByRole('list', { name: 'Possible answers' })).toBeNull();
  });

  it('thinks under a question before any answer exists', () => {
    show([question], 'submitted');
    expect(screen.getByRole('log')).toHaveTextContent('Thinking…');
  });

  it('tells the visitor it is an AI assistant that can be wrong, and that nothing is kept', () => {
    show([question], 'submitted');
    expect(screen.getByText('AI assistant · knows my work')).toBeInTheDocument();
    expect(
      screen.getByText(/AI version.*It can be wrong, and this site keeps none of your conversations\./)
    ).toBeInTheDocument();
  });

  it('names the step it is on instead of thinking', () => {
    render(
      <Conversation
        messages={[question]}
        status="submitted"
        step="projects"
        notices={{}}
        avatarRef={createRef()}
        onRestart={vi.fn()}
        onRetry={vi.fn()}
        onAsk={vi.fn()}
        onClose={vi.fn()}
      />,
      { wrapper: InEnglish }
    );
    expect(screen.getByRole('status')).toHaveTextContent('Reading my projects…');
  });

  it('says an answer stopped before its first words, and asks it again', () => {
    const onRetry = show([question], 'ready', vi.fn(), 'stopped');
    expect(screen.getByRole('status')).toHaveTextContent('Stopped.');
    expect(screen.queryByRole('link', { name: 'Email me' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('offers a retry and a direct contact when the assistant is unavailable', () => {
    const onRetry = show([question], 'error', vi.fn(), 'unavailable');
    expect(screen.getByRole('status')).toHaveTextContent('I can’t answer right now.');
    expect(screen.getByRole('button', { name: 'Book a call' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Email me' })).toHaveAttribute('href', 'mailto:contact@lenysauzet.com');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('gives each refusal its own words and only the remedies that help', () => {
    show([question], 'error', vi.fn(), 'rate-limited');
    expect(screen.getByRole('status')).toHaveTextContent('Give me a minute.');
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Email me' })).toBeNull();
  });

  it('offers a direct contact but no retry while the assistant is switched off', () => {
    show([question], 'error', vi.fn(), 'disabled');
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Email me' })).toBeInTheDocument();
  });

  it('opens an outside source in a new tab and names an untitled one by its host', () => {
    show(
      [
        question,
        {
          id: 'a',
          role: 'assistant',
          metadata: { thought: 2400 },
          parts: [
            { type: 'text', text: 'Yes.' },
            { type: 'source-url', sourceId: 'tolk', url: 'https://tolk.ai/' },
          ],
        },
      ],
      'ready'
    );
    const header = screen.getByRole('button', { name: 'Thought for 2 s · 1 source' });
    expect(header).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'tolk.ai' })).toBeNull();
    fireEvent.click(header);
    expect(header).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'tolk.ai' })).toHaveAttribute('target', '_blank');
  });

  it('says how long it thought when it read nothing, and regenerates the latest answer', () => {
    const onRetry = show(
      [question, { id: 'a', role: 'assistant', metadata: { thought: 600 }, parts: [{ type: 'text', text: 'Yes.' }] }],
      'ready'
    );
    expect(screen.getByText('Thought for 1 s')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Regenerate the answer' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
