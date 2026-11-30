import type { ReactNode } from 'react';
import type { Components } from 'streamdown';

import { focusRing } from '@/components/shared/styles';
import { isTrustedLink } from '@/lib/ask/links';
import { cn } from '@/lib/utils';

const PROSE = 'text-sm leading-relaxed text-foreground/90';

function AnswerLink({ href, children }: { href?: string; children?: ReactNode }) {
  if (!href || !isTrustedLink(href)) return <>{children}</>;
  const mail = href.startsWith('mailto:');
  return (
    <a
      href={href}
      target={mail ? undefined : '_blank'}
      rel={mail ? undefined : 'noopener noreferrer'}
      className={cn(
        'rounded-sm font-medium whitespace-nowrap text-foreground underline decoration-foreground/30 underline-offset-[3px] transition-[text-decoration-color] duration-200 hover:decoration-foreground',
        focusRing
      )}
    >
      {children}
    </a>
  );
}

export const MARKDOWN: Components = {
  p: ({ children }) => <p className={cn(PROSE, '[&+*]:mt-3')}>{children}</p>,
  strong: ({ children }) => <strong className="font-medium text-foreground">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  ul: ({ children }) => (
    <ul className={cn(PROSE, 'my-3 flex list-disc flex-col gap-1.5 pl-5 marker:text-subtle-foreground')}>{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className={cn(PROSE, 'my-3 flex list-decimal flex-col gap-1.5 pl-5 marker:text-subtle-foreground')}>
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1">{children}</li>,
  a: ({ href, children }) => <AnswerLink href={href}>{children}</AnswerLink>,
};
