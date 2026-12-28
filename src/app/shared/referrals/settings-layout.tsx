'use client';

import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { adminPrimaryButtonClass } from '@/components/ui/admin-page-shell';
import cn from '@/utils/class-names';
import StaffLink from '@/app/shared/staff-link';
import type { UserRef } from '@/types/referrals';
import { formatDate } from './format';
import { FieldError } from './ui';

/** A titled list of settings, one per line. */
export function SettingGroup({
  step,
  title,
  description,
  children,
}: {
  step?: React.ReactNode;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white">
      <div className="flex items-start gap-3 border-b border-gray-100 bg-gray-50/70 px-4 py-3">
        {step !== undefined && (
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#143087] text-xs font-semibold text-white">
            {step}
          </span>
        )}
        <div>
          <h4 className="text-sm font-semibold text-gray-900">{title}</h4>
          {description && <p className="mt-0.5 text-xs leading-5 text-gray-500">{description}</p>}
        </div>
      </div>
      <div className="divide-y divide-gray-100 px-4">{children}</div>
    </section>
  );
}

/** One setting: what it is on one side, its control on the other. All controls line up. */
export function SettingRow({
  label,
  hint,
  error,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2 py-3.5 sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-center sm:gap-6">
      <div>
        <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-900">
          {label}
        </label>
        {hint && <p className="mt-0.5 text-xs leading-5 text-gray-500">{hint}</p>}
        <FieldError message={error} />
      </div>
      <div>{children}</div>
    </div>
  );
}

export function NumberSetting({
  label,
  hint,
  unit,
  error,
  value,
  disabled,
  min = 0,
  placeholder,
  onChange,
}: {
  label: string;
  hint?: string;
  unit: string;
  error?: string;
  value: string;
  disabled?: boolean;
  min?: number;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <SettingRow label={label} hint={hint} error={error} htmlFor={id}>
      <Input
        id={id}
        type="number"
        step="any"
        min={min}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        suffix={<span className="whitespace-nowrap text-xs text-gray-500">{unit}</span>}
      />
    </SettingRow>
  );
}

/** Quiet until something changes; then it asks for the reason and offers to save. */
export function SaveBar({
  dirty,
  pending,
  reason,
  onReason,
  reasonError,
  onReset,
  updatedAt,
  updatedBy,
}: {
  dirty: boolean;
  pending: boolean;
  reason: string;
  onReason: (value: string) => void;
  reasonError?: string;
  onReset: () => void;
  updatedAt: string | null;
  updatedBy: UserRef | undefined;
}) {
  const { t, i18n } = useTranslation('referrals');

  if (!dirty) {
    return updatedAt ? (
      <p className="text-xs text-gray-500">
        {t('last_updated')}: {formatDate(updatedAt, i18n.language)}
        {updatedBy && (
          <>
            {' '}
            · <StaffLink user={updatedBy} inline />
          </>
        )}
      </p>
    ) : null;
  }

  return (
    <div className="sticky bottom-4 z-10 flex flex-wrap items-end gap-3 rounded-lg border border-[#143087]/30 bg-white p-4 shadow-lg">
      <div className="min-w-[14rem] flex-1">
        <Input
          label={t('reason_label')}
          placeholder={t('reason_placeholder')}
          maxLength={500}
          value={reason}
          onChange={(e) => onReason(e.target.value)}
        />
        <FieldError message={reasonError} />
      </div>
      <div className="flex gap-2">
        <Button type="button" variant="outline" disabled={pending} onClick={onReset}>
          {t('reset')}
        </Button>
        <Button type="submit" className={cn(adminPrimaryButtonClass)} isLoading={pending}>
          {t('save_changes')}
        </Button>
      </div>
    </div>
  );
}
