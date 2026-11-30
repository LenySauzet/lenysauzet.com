'use client';

import { RefreshIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';

import { BookButton, EmailLink, PILL } from './Offer';

interface RemediesProps {
  retry: boolean;
  contact: boolean;
  onRetry?: () => void;
  className?: string;
}

export function Remedies({ retry, contact, onRetry, className }: RemediesProps) {
  const t = useTranslations('Ask');
  if (!(retry && onRetry) && !contact) return null;

  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {retry && onRetry && (
        <button type="button" onClick={onRetry} className={PILL}>
          <HugeiconsIcon icon={RefreshIcon} size={13} strokeWidth={2} />
          {t('retry')}
        </button>
      )}
      {contact && (
        <>
          <BookButton />
          <EmailLink />
        </>
      )}
    </div>
  );
}
