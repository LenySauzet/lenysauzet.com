import { memo } from 'react';

import { textOf } from '@/lib/ask/conversation';
import type { Message } from '@/lib/ask/protocol';
import { cn } from '@/lib/utils';

import { BUBBLE_RIM } from '../styles';

export const UserMessage = memo(function UserMessage({ message, className }: { message: Message; className?: string }) {
  return (
    <p
      className={cn(
        'relative max-w-[85%] rounded-2xl rounded-br-md bg-foreground/[0.06] px-4 py-2.5 text-sm leading-relaxed text-foreground shadow-[inset_0_1px_0_oklch(from_var(--glare)_l_c_h/0.04)]',
        className
      )}
    >
      {textOf(message)}
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] p-px" style={BUBBLE_RIM} />
    </p>
  );
});
