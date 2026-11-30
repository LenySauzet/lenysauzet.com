'use client';

import { Calendar03Icon, Download01Icon, Mail01Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslations } from 'next-intl';

import siteConfig from '@/config/site';
import { useBooking } from '@/hooks/use-booking';
import { useResumeAnchor } from '@/hooks/use-resume-anchor';
import type { Action } from '@/lib/ask/protocol';
import { cn } from '@/lib/utils';

import { glassButton } from '../styles';

export const PILL = cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium', glassButton);

export function BookButton({ className }: { className?: string }) {
  const t = useTranslations('Commands');
  const book = useBooking();

  return (
    <button type="button" onClick={book} className={cn(PILL, className)}>
      <HugeiconsIcon icon={Calendar03Icon} size={13} strokeWidth={2} />
      {t('bookCall')}
    </button>
  );
}

export function EmailLink({ className }: { className?: string }) {
  const t = useTranslations('Ask');

  return (
    <a href={`mailto:${siteConfig.email}`} title={siteConfig.email} className={cn(PILL, className)}>
      <HugeiconsIcon icon={Mail01Icon} size={13} strokeWidth={2} />
      {t('email')}
    </a>
  );
}

export function ContactButtons({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      <BookButton />
      <EmailLink />
    </div>
  );
}

function ResumeLink({ className }: { className?: string }) {
  const t = useTranslations('Commands');
  const resume = useResumeAnchor();

  return (
    <a {...resume} className={cn(PILL, className)}>
      <HugeiconsIcon icon={Download01Icon} size={13} strokeWidth={2} />
      {t('resume')}
    </a>
  );
}

export function Offer({ action, className }: { action?: Action; className?: string }) {
  if (action === 'book') return <ContactButtons className={className} />;
  if (action === 'resume') return <ResumeLink className={className} />;
  return null;
}
