'use client';

import React from 'react';
import { useTranslation } from 'react-i18next';
import { PiPencilSimpleLineBold, PiXBold } from 'react-icons/pi';
import Spinner from '@/components/ui/spinner';
import cn from '@/utils/class-names';

interface BulkActionBarProps {
  count: number;
  busy: boolean;
  canEdit: boolean;
  onEdit: () => void;
  onClear: () => void;
}

/** Floating bar shown while one or more regions are selected. */
export default function BulkActionBar({
  count,
  busy,
  canEdit,
  onEdit,
  onClear,
}: BulkActionBarProps) {
  const { t } = useTranslation();
  if (count <= 0) return null;

  return (
    <div
      role="region"
      aria-label={t('geo_bulk_bar_label', 'Bulk actions')}
      className={cn(
        'fixed bottom-6 left-1/2 z-40 -translate-x-1/2 motion-safe:animate-geo-rise',
        'flex max-w-[calc(100vw-1.5rem)] items-center gap-3 rounded-2xl border border-white/10',
        'bg-gray-900 py-2.5 ps-4 pe-2.5 text-white shadow-2xl shadow-[#143087]/30'
      )}
    >
      <div className="flex items-center gap-2.5">
        {busy ? (
          <Spinner size="sm" color="current" className="text-white" />
        ) : (
          <span className="flex h-7 min-w-[1.75rem] items-center justify-center rounded-full bg-white px-2 text-sm font-bold text-[#143087]">
            {count}
          </span>
        )}
        <span className="text-sm font-medium" aria-live="polite">
          {busy
            ? t('geo_bulk_updating_short', 'Updating…')
            : t('geo_bulk_selected', {
                defaultValue: '{{count}} selected',
                count,
              })}
        </span>
      </div>

      <span className="h-6 w-px bg-white/15" aria-hidden />

      {canEdit && (
        <button
          type="button"
          disabled={busy}
          onClick={onEdit}
          className="flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#143087] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <PiPencilSimpleLineBold className="h-4 w-4" />
          {t('geo_bulk_edit', 'Bulk edit')}
        </button>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={onClear}
        aria-label={t('geo_bulk_clear', 'Clear selection')}
        title={t('geo_bulk_clear', 'Clear selection')}
        className="flex h-9 w-9 items-center justify-center rounded-xl text-white/70 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        <PiXBold className="h-4 w-4" />
      </button>
    </div>
  );
}
