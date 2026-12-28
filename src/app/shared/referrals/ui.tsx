'use client';

import React from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Pagination from '@/components/ui/pagination';
import Spinner from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { Textarea } from '@/components/ui/textarea';
import { routes } from '@/config/routes';
import cn from '@/utils/class-names';
import { formatMoney } from './format';

export const selectCls =
  'h-10 rounded-md border border-gray-300 bg-white ps-3 pe-9 text-sm text-gray-900 outline-none rtl:bg-[position:left_0.5rem_center] ring-[#143087]/20 focus:ring-2';

type BadgeColor = 'primary' | 'secondary' | 'danger' | 'info' | 'success' | 'warning';

const COLORS: Record<string, Record<string, BadgeColor>> = {
  referral: { registered: 'info', qualified: 'success', expired: 'secondary', cancelled: 'danger' },
  reward: { pending: 'warning', approved: 'info', paid: 'success', cancelled: 'secondary', reversed: 'danger' },
  payout: { draft: 'warning', approved: 'info', paid: 'success' },
  flag: { open: 'warning', approved: 'success', rejected: 'danger' },
  influencer: { active: 'success', inactive: 'secondary' },
};

/** Status badge. Labels come from `{kind}_status_{value}` in the referrals namespace. */
export function StatusBadge({
  kind,
  value,
}: {
  kind: keyof typeof COLORS;
  value: string | null | undefined;
}) {
  const { t } = useTranslation('referrals');
  if (!value) return <span className="text-gray-400">—</span>;
  return (
    <Badge variant="flat" color={COLORS[kind]?.[value] ?? 'secondary'}>
      {t(`${kind}_status_${value}`, { defaultValue: value })}
    </Badge>
  );
}

export function NoAccess() {
  const { t } = useTranslation('referrals');
  return (
    <div className="rounded-md border border-gray-200 bg-white p-6 text-sm text-gray-600">
      {t('no_permission')}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex h-64 items-center justify-center">
      <Spinner size="lg" />
    </div>
  );
}

export function LoadError({ onRetry, notFound }: { onRetry?: () => void; notFound?: boolean }) {
  const { t } = useTranslation('referrals');
  return (
    <div className="rounded-md border border-gray-200 bg-white p-6">
      <Text className="text-gray-700">{notFound ? t('not_found') : t('load_error')}</Text>
      {onRetry && !notFound && (
        <Button className="mt-4" onClick={onRetry}>
          {t('retry')}
        </Button>
      )}
    </div>
  );
}

export function httpStatus(error: any): number | undefined {
  return error?.response?.status;
}

export function Empty({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-dashed border-gray-300 bg-white py-12 text-center text-sm text-gray-500">
      {message}
    </div>
  );
}

export function Section({
  title,
  actions,
  children,
  className,
}: {
  title?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('rounded-lg border border-gray-200 bg-white p-5 shadow-sm', className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h3 className="text-base font-semibold text-gray-900">{title}</h3>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-gray-100 py-2.5 last:border-0 sm:grid-cols-3">
      <Text className="text-sm font-medium text-gray-500">{label}</Text>
      <div className="text-sm text-gray-900 sm:col-span-2">{children}</div>
    </div>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-sm text-red-500">{message}</p>;
}

/** Optional "Reason for change" field shown on every save form. */
export function ReasonField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { t } = useTranslation('referrals');
  return (
    <div>
      <Textarea
        label={t('reason_label')}
        placeholder={t('reason_placeholder')}
        value={value}
        maxLength={500}
        rows={2}
        onChange={(e) => onChange(e.target.value)}
      />
      <FieldError message={error} />
    </div>
  );
}

export function Table({
  head,
  children,
  minWidth = 900,
}: {
  head: React.ReactNode[];
  children: React.ReactNode;
  minWidth?: number;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
      <table className="w-full text-sm" style={{ minWidth }}>
        <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
          <tr>
            {head.map((cell, i) => (
              <th key={i} className="px-4 py-3 text-start font-semibold">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={cn('px-4 py-3 text-gray-700', className)}>{children}</td>;
}

export function Pager({
  total,
  pageSize,
  page,
  onChange,
}: {
  total: number;
  pageSize: number;
  page: number;
  onChange: (page: number) => void;
}) {
  if (total <= pageSize) return null;
  return (
    <div className="flex justify-end">
      <Pagination total={total} pageSize={pageSize} current={page} onChange={onChange} showLessItems />
    </div>
  );
}

export function ReferralLink({ id }: { id: number | null | undefined }) {
  if (id === null || id === undefined) return <span>—</span>;
  return (
    <Link href={routes.referrals.detail(id)} className="font-semibold text-[#143087] hover:underline">
      #{id}
    </Link>
  );
}

/** Spent / reserved / remaining bar for an influencer deal budget. */
export function BudgetBar({
  cap,
  spent,
  reserved,
  locale,
}: {
  cap: number | null;
  spent: number;
  reserved: number;
  locale: string;
}) {
  const { t } = useTranslation('referrals');
  if (cap === null) {
    return (
      <div className="text-xs text-gray-600">
        {t('budget_no_limit')} · {t('budget_spent')}: {formatMoney(spent, locale)} ·{' '}
        {t('budget_reserved')}: {formatMoney(reserved, locale)}
      </div>
    );
  }
  const pct = (v: number) => (cap > 0 ? Math.min(100, (v / cap) * 100) : 0);
  const remaining = Math.max(0, cap - spent - reserved);
  return (
    <div className="space-y-1.5">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
        <div className="bg-[#143087]" style={{ width: `${pct(spent)}%` }} />
        <div className="bg-amber-400" style={{ width: `${pct(reserved)}%` }} />
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
        <span>
          <span className="me-1 inline-block h-2 w-2 rounded-full bg-[#143087]" />
          {t('budget_spent')}: {formatMoney(spent, locale)}
        </span>
        <span>
          <span className="me-1 inline-block h-2 w-2 rounded-full bg-amber-400" />
          {t('budget_reserved')}: {formatMoney(reserved, locale)}
        </span>
        <span>
          {t('budget_remaining')}: {formatMoney(remaining, locale)} / {formatMoney(cap, locale)}
        </span>
      </div>
    </div>
  );
}
