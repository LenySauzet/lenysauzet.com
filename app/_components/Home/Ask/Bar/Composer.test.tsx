import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useIslandStore } from '@/hooks/use-island-store';
import { InEnglish } from '@/test/intl';
import { fakeMicrophone } from '@/test/recorder';

import { Composer } from './Composer';

vi.mock('motion/react', async (original) => ({
  ...(await original<typeof import('motion/react')>()),
  AnimatePresence: ({ children }: { children: ReactNode }) => children,
}));

function Field({
  onSend = vi.fn(),
  onStop = vi.fn(),
  busy = false,
}: {
  onSend?: (text: string) => void;
  onStop?: () => void;
  busy?: boolean;
}) {
  const [draft, setDraft] = useState('');
  return (
    <Composer
      inputRef={createRef()}
      draft={draft}
      onDraft={setDraft}
      onSend={(text) => {
        onSend(text);
        setDraft('');
      }}
      onStop={onStop}
      busy={busy}
      lit
      written
      framed={false}
      writeDelay={0}
      onFocus={vi.fn()}
      onPointerDown={vi.fn()}
    />
  );
}

const field = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Ask Lény' });

describe('Composer dictation', () => {
  beforeEach(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  afterEach(() => vi.unstubAllGlobals());

  it('records, then puts the cleaned-up words after what was typed', async () => {
    const { fetch, track } = fakeMicrophone();
    render(<Field />, { wrapper: InEnglish });
    fireEvent.change(field(), { target: { value: 'I wonder' } });

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Stop and insert' }));

    await waitFor(() => expect(field().value).toBe('I wonder Are you available?'));
    expect(fetch).toHaveBeenCalledWith('/api/ask/transcribe', expect.objectContaining({ method: 'POST' }));
    expect(track.stop).toHaveBeenCalled();
  });

  it('sends what was said in one go', async () => {
    fakeMicrophone();
    const onSend = vi.fn();
    render(<Field onSend={onSend} />, { wrapper: InEnglish });

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Stop and send' }));

    await waitFor(() => expect(onSend).toHaveBeenCalledWith('Are you available?'));
  });

  it('throws the recording away on cancel, without transcribing it', async () => {
    const { fetch, track } = fakeMicrophone();
    render(<Field />, { wrapper: InEnglish });

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));
    await screen.findByRole('button', { name: 'Stop and insert' });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel dictation' }));

    expect(await screen.findByRole('button', { name: 'Dictate' })).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
    expect(track.stop).toHaveBeenCalled();
    expect(field().value).toBe('');
  });

  it('says in the island when the microphone is refused', async () => {
    fakeMicrophone({ refused: true });
    render(<Field />, { wrapper: InEnglish });

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));

    await waitFor(() =>
      expect(useIslandStore.getState().presented).toContainEqual(
        expect.objectContaining({ id: 'announcement', message: 'Microphone access is off' })
      )
    );
    expect(screen.getByRole('button', { name: 'Dictate' })).toBeInTheDocument();
  });

  it('acts on the first stop only, so a second click cannot turn an insert into a send', async () => {
    const { fetch } = fakeMicrophone();
    const onSend = vi.fn();
    render(<Field onSend={onSend} />, { wrapper: InEnglish });

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Stop and insert' }));
    fireEvent.click(screen.getByRole('button', { name: 'Stop and send' }));

    await waitFor(() => expect(field().value).toBe('Are you available?'));
    expect(fetch).toHaveBeenCalledOnce();
    expect(onSend).not.toHaveBeenCalled();
  });

  it('keeps what was said in the field when an answer is still on its way', async () => {
    fakeMicrophone();
    const onSend = vi.fn();
    render(<Field onSend={onSend} busy />, { wrapper: InEnglish });

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Stop and send' }));

    await waitFor(() => expect(field().value).toBe('Are you available?'));
    expect(onSend).not.toHaveBeenCalled();
  });

  it('says when dictation is rate limited, rather than a generic failure', async () => {
    fakeMicrophone({ refusal: { code: 'rate-limited', status: 429 } });
    render(<Field />, { wrapper: InEnglish });

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Stop and insert' }));

    await waitFor(() =>
      expect(useIslandStore.getState().presented).toContainEqual(
        expect.objectContaining({ message: 'That’s a lot of dictation in a short time. Give me a minute.' })
      )
    );
  });

  it('cancels with Escape while the browser is still asking for the microphone', async () => {
    fakeMicrophone({ pending: true });
    render(<Field />, { wrapper: InEnglish });

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Cancel dictation' }), { key: 'Escape' });

    expect(await screen.findByRole('button', { name: 'Dictate' })).toBeInTheDocument();
  });

  it('lets the microphone go when recording cannot start', async () => {
    const { track } = fakeMicrophone({ broken: true });
    render(<Field />, { wrapper: InEnglish });

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));

    await waitFor(() => expect(track.stop).toHaveBeenCalled());
    expect(await screen.findByRole('button', { name: 'Dictate' })).toBeInTheDocument();
    expect(useIslandStore.getState().presented).toContainEqual(
      expect.objectContaining({ message: 'I couldn’t transcribe that' })
    );
  });

  it('offers no microphone where the browser cannot record', () => {
    render(<Field />, { wrapper: InEnglish });

    expect(screen.queryByRole('button', { name: 'Dictate' })).toBeNull();
  });
});

describe('Composer while an answer is on its way', () => {
  it('turns send into stop, and stops the answer without sending', () => {
    const onSend = vi.fn();
    const onStop = vi.fn();
    render(<Field onSend={onSend} onStop={onStop} busy />, { wrapper: InEnglish });

    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Stop answering' }));
    expect(onStop).toHaveBeenCalledOnce();
    expect(onSend).not.toHaveBeenCalled();
  });

  it('ignores the second click of a double click, which lands on stop just after sending', () => {
    const onStop = vi.fn();
    render(<Field onStop={onStop} busy />, { wrapper: InEnglish });

    fireEvent.click(screen.getByRole('button', { name: 'Stop answering' }), { detail: 2 });
    expect(onStop).not.toHaveBeenCalled();
  });
});
