'use client';

import cn from '@/utils/class-names';
import { UiString } from '@/components/ui/ui-string';

const zatcaStyles: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  QUEUED: 'bg-yellow-100 text-yellow-800',
  SUBMITTING: 'bg-yellow-100 text-yellow-800',
  CLEARED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  FAILED: 'bg-red-100 text-red-800',
  NOT_SUBMITTED: 'bg-gray-100 text-gray-600',
};

const documentLabels: Record<string, string> = {
  INVOICE: 'Invoice',
  CREDIT_NOTE: 'Credit Note',
  DEBIT_NOTE: 'Debit Note',
};

export function B2bZatcaChip({
  status,
  className,
}: {
  status?: string | null;
  className?: string;
}) {
  const value = status || 'PENDING';
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium',
        zatcaStyles[value] ?? 'bg-gray-100 text-gray-600',
        className
      )}
    >
      <UiString value={value.replace(/_/g, ' ')} />
    </span>
  );
}

export function B2bDocumentChip({
  type,
  className,
}: {
  type?: string | null;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700',
        className
      )}
    >
      <UiString value={String(documentLabels[type ?? ''] ?? type ?? '')} />
    </span>
  );
}
