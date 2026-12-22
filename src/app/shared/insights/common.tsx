'use client';

import { useState, type ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  PiArrowsClockwiseBold,
  PiFunnelBold,
  PiInfoBold,
  PiMagnifyingGlassBold,
} from 'react-icons/pi';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/datepicker';
import { Loader } from '@/components/ui/loader';
import { usePermissions } from '@/context/PermissionsContext';
import cn from '@/utils/class-names';
import { localeRangeArrow } from '@/utils/locale-range-arrow';
import {
  DATE_DISPLAY_FORMAT,
  formatIsoDate,
  parseIsoDate,
} from '@/app/shared/doctor-targets/dates';
import type {
  InsightsEnvelope,
  InsightsPeriodParams,
  Rate,
  RateOrNote,
  ReservationSourceFilter,
} from '@/types/insights';
import {
  DEFAULT_RANGE_DAYS,
  describeRate,
  formatInterval,
  formatPercent,
  humanize,
  isRate,
  lastDaysRange,
  validateRange,
} from './format';

/* --------------------------------------------------------------- access */

/** `insights` opens the screens; `dashboard.total_revenue` unlocks money columns. */
export function useInsightsAccess() {
  const { permissions } = usePermissions();

  return {
    canView: permissions.includes('insights'),
    canSeeRevenue: permissions.includes('dashboard.total_revenue'),
  };
}

/** Translate an API code (reason, severity, channel…) and fall back to a readable label. */
export function useCodeLabel() {
  const { t } = useTranslation('insights');

  return (prefix: string, code: string | null | undefined) =>
    code ? t(`${prefix}_${code}`, humanize(code)) : '—';
}

/* ------------------------------------------------------------ primitives */

type Tone = 'red' | 'amber' | 'green' | 'blue' | 'gray' | 'purple';

const PILL_TONES: Record<Tone, string> = {
  red: 'bg-red-50 text-red-700 ring-red-200 dark:bg-red-900/20 dark:text-red-300 dark:ring-red-900/40',
  amber:
    'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-900/20 dark:text-amber-200 dark:ring-amber-900/40',
  green:
    'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:ring-emerald-900/40',
  blue: 'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:ring-blue-900/40',
  gray: 'bg-gray-100 text-gray-700 ring-gray-200 dark:bg-gray-700/40 dark:text-gray-300 dark:ring-gray-600',
  purple:
    'bg-purple-50 text-purple-700 ring-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:ring-purple-900/40',
};

export function Pill({
  tone = 'gray',
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
        PILL_TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Notice({
  tone = 'blue',
  children,
  className,
}: {
  tone?: 'blue' | 'amber' | 'red' | 'gray';
  children: ReactNode;
  className?: string;
}) {
  const tones = {
    blue: 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900/40 dark:bg-blue-900/20 dark:text-blue-200',
    amber:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/40 dark:bg-amber-900/20 dark:text-amber-200',
    red: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-200',
    gray: 'border-gray-200 bg-gray-50 text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300',
  } as const;

  return (
    <div className={cn('rounded-xl border px-4 py-3 text-sm', tones[tone], className)}>
      {children}
    </div>
  );
}

export function Card({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800',
        className
      )}
    >
      {title || action ? (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            {title ? (
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                {title}
              </h3>
            ) : null}
            {description ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">{description}</p>
            ) : null}
          </div>
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}

/** "Not enough data": a cell with fewer than 5 records. Never render it as 0. */
export function SuppressedValue() {
  const { t } = useTranslation('insights');

  return (
    <span
      className="text-xs italic text-gray-400"
      title={t('insights_suppressed_hint', 'Fewer than 5 records: hidden to protect privacy and avoid misleading numbers.')}
    >
      {t('insights_not_enough_data', 'Not enough data')}
    </span>
  );
}

/** A rate is always shown with its 95% interval and sample size. */
export function RateValue({
  rate,
  className,
}: {
  rate: RateOrNote | null | undefined;
  className?: string;
}) {
  const { t } = useTranslation('insights');

  if (!rate) return <span className="text-gray-400">—</span>;

  if (!isRate(rate)) {
    return (
      <span className="text-xs italic text-gray-400" title={'note' in rate ? rate.note : undefined}>
        {t('insights_too_few_mature', 'Too few mature patients')}
      </span>
    );
  }

  if (rate.n === 0 || rate.rate === null) {
    return <span className="text-gray-400">—</span>;
  }

  const interval = formatInterval(rate.low, rate.high);

  return (
    <span className={cn('inline-flex flex-col leading-tight', className)} title={describeRate(rate as Rate)}>
      <span className="font-semibold text-gray-900 dark:text-white">
        {formatPercent(rate.rate)}
      </span>
      <span className="text-[11px] text-gray-500 dark:text-gray-400">
        {interval ? `${interval} · ` : ''}n={rate.n.toLocaleString()}
      </span>
    </span>
  );
}

/** Collapsible list of the API's `definitions` text. */
export function DefinitionsPanel({ definitions }: { definitions?: Record<string, string> }) {
  const { t } = useTranslation('insights');
  const entries = Object.entries(definitions ?? {});

  if (entries.length === 0) return null;

  return (
    <details className="group rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm dark:border-gray-700 dark:bg-gray-800">
      <summary className="flex cursor-pointer select-none items-center gap-2 font-medium text-gray-700 dark:text-gray-200">
        <PiInfoBold className="h-4 w-4 text-[#143087]" />
        {t('insights_definitions', 'How to read this report')}
      </summary>
      <dl className="mt-3 space-y-2">
        {entries.map(([key, text]) => (
          <div key={key}>
            <dt className="font-semibold text-gray-800 dark:text-gray-100">{humanize(key)}</dt>
            <dd className="text-gray-600 dark:text-gray-400">{text}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

/* ----------------------------------------------------------------- table */

export interface Column<R> {
  key: string;
  header: ReactNode;
  align?: 'left' | 'right' | 'center';
  className?: string;
  render: (row: R, index: number) => ReactNode;
}

export function DataTable<R>({
  columns,
  rows,
  getKey,
  empty,
  rowClassName,
}: {
  columns: Column<R>[];
  rows: R[];
  getKey: (row: R, index: number) => string | number;
  empty?: ReactNode;
  rowClassName?: (row: R) => string | undefined;
}) {
  const { t } = useTranslation('insights');

  if (rows.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
        {empty ?? t('insights_no_rows', 'Nothing to show for this period.')}
      </p>
    );
  }

  const align = { left: 'text-start', right: 'text-end', center: 'text-center' } as const;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-700">
            {columns.map((column) => (
              <th
                key={column.key}
                className={cn(
                  'whitespace-nowrap px-3 py-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400',
                  align[column.align ?? 'left'],
                  column.className
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {rows.map((row, index) => (
            <tr key={getKey(row, index)} className={cn('align-top', rowClassName?.(row))}>
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={cn(
                    'px-3 py-2.5 text-gray-700 dark:text-gray-200',
                    align[column.align ?? 'left'],
                    column.className
                  )}
                >
                  {column.render(row, index)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* --------------------------------------------------------------- filters */

export function defaultPeriod(): InsightsPeriodParams {
  return lastDaysRange(DEFAULT_RANGE_DAYS);
}

const SOURCES: ReservationSourceFilter[] = ['Application', 'Website', 'Dashboard'];

const FIELD_LABEL =
  'text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400';
const FIELD_INPUT =
  'h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-[#143087] focus:ring-2 focus:ring-[#143087]/20 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100';

/** Shared period + channel filter bar (the API allows at most 366 days). */
export function InsightsFilterBar({
  value,
  onApply,
  showChannelFilters = true,
}: {
  value: InsightsPeriodParams;
  onApply: (next: InsightsPeriodParams) => void;
  showChannelFilters?: boolean;
}) {
  const { t } = useTranslation('insights');
  const [from, setFrom] = useState<Date | null>(() => parseIsoDate(value.from));
  const [to, setTo] = useState<Date | null>(() => parseIsoDate(value.to));
  const [source, setSource] = useState<string>(value.reservation_source ?? '');
  const [campaign, setCampaign] = useState<string>(value.source_campaign ?? '');

  const fromIso = formatIsoDate(from);
  const toIso = formatIsoDate(to);
  const rangeError = validateRange(fromIso, toIso);
  const incomplete = !fromIso || !toIso;

  const apply = () => {
    if (incomplete || rangeError) return;
    onApply({
      from: fromIso,
      to: toIso,
      ...(showChannelFilters && source
        ? { reservation_source: source as ReservationSourceFilter }
        : {}),
      ...(showChannelFilters && campaign.trim()
        ? { source_campaign: campaign.trim() }
        : {}),
    });
  };

  const reset = () => {
    const range = defaultPeriod();
    setFrom(parseIsoDate(range.from));
    setTo(parseIsoDate(range.to));
    setSource('');
    setCampaign('');
    onApply(range);
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex rounded-lg bg-blue-50 p-2 text-[#143087]">
          <PiFunnelBold className="h-5 w-5" />
        </div>
        <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
          {t('insights_filters', 'Filters')}
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label className={FIELD_LABEL}>{t('insights_date_from', 'Date from')}</label>
          <DatePicker
            selected={from}
            onChange={(date: Date | null) => setFrom(date)}
            dateFormat={DATE_DISPLAY_FORMAT}
            placeholderText="dd/mm/yyyy"
            maxDate={to ?? undefined}
            inputProps={{
              className: 'w-full',
              inputClassName: 'border-gray-200 dark:border-gray-700 rounded-lg',
            }}
          />
        </div>
        <div className="space-y-1.5">
          <label className={FIELD_LABEL}>{t('insights_date_to', 'Date to')}</label>
          <DatePicker
            selected={to}
            onChange={(date: Date | null) => setTo(date)}
            dateFormat={DATE_DISPLAY_FORMAT}
            placeholderText="dd/mm/yyyy"
            minDate={from ?? undefined}
            inputProps={{
              className: 'w-full',
              inputClassName: 'border-gray-200 dark:border-gray-700 rounded-lg',
            }}
          />
        </div>

        {showChannelFilters ? (
          <>
            <div className="space-y-1.5">
              <label className={FIELD_LABEL}>
                {t('insights_reservation_source', 'Booking source')}
              </label>
              <select
                className={FIELD_INPUT}
                value={source}
                onChange={(event) => setSource(event.target.value)}
              >
                <option value="">{t('insights_all_sources', 'All sources')}</option>
                {SOURCES.map((item) => (
                  <option key={item} value={item}>
                    {t(`insights_source_${item}`, item)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className={FIELD_LABEL}>
                {t('insights_source_campaign', 'Channel / campaign')}
              </label>
              <input
                className={FIELD_INPUT}
                value={campaign}
                maxLength={100}
                placeholder={t('insights_source_campaign_ph', 'e.g. google, website')}
                onChange={(event) => setCampaign(event.target.value)}
              />
            </div>
          </>
        ) : null}
      </div>

      {rangeError ? (
        <p className="mt-3 text-sm text-red-600">
          {rangeError === 'order'
            ? t('insights_range_order', 'The start date must be before the end date.')
            : t('insights_range_too_long', 'The period may not exceed 366 days.')}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-3">
        <Button
          size="sm"
          onClick={apply}
          disabled={incomplete || Boolean(rangeError)}
          className="bg-[#143087] text-white hover:bg-[#0F2466]"
        >
          <PiMagnifyingGlassBold className="me-2 h-4 w-4" />
          {t('insights_apply', 'Apply')}
        </Button>
        <Button size="sm" variant="outline" onClick={reset}>
          <PiArrowsClockwiseBold className="me-2 h-4 w-4" />
          {t('insights_reset', 'Reset')}
        </Button>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- report shell */

type InsightsQuery<T> = UseQueryResult<
  InsightsEnvelope<T>,
  Error & { response?: { status?: number } }
>;

/**
 * Wraps one report: permission check, loading, 403 / 422 / generic error states,
 * and the "refreshing" hint when filters change. Children get the unwrapped data.
 */
export function ReportShell<T>({
  query,
  canView,
  filters,
  noPermissionText,
  children,
}: {
  query: InsightsQuery<T>;
  canView: boolean;
  filters?: ReactNode;
  noPermissionText?: string;
  children: (data: T) => ReactNode;
}) {
  const { t } = useTranslation('insights');

  if (!canView) {
    return (
      <Notice tone="gray">
        {noPermissionText ??
          t('insights_no_permission', 'You do not have permission to view insights.')}
      </Notice>
    );
  }

  const data = query.data?.data;

  if (query.isLoading && !data) {
    return (
      <div className="space-y-6">
        {filters}
        <div className="flex min-h-[320px] items-center justify-center">
          <Loader size="xl" />
        </div>
      </div>
    );
  }

  if (query.isError && !data) {
    const status = query.error?.response?.status;
    const forbidden = status === 403;

    return (
      <div className="space-y-6">
        {filters}
        <Notice tone={forbidden ? 'gray' : 'red'}>
          <p className="font-medium">
            {forbidden
              ? noPermissionText ??
                t('insights_no_permission', 'You do not have permission to view insights.')
              : t('insights_load_error', 'Could not load this report.')}
          </p>
          {!forbidden && query.error?.message ? (
            <p className="mt-1 opacity-80">{query.error.message}</p>
          ) : null}
          {!forbidden && status !== 422 ? (
            <button
              type="button"
              onClick={() => query.refetch()}
              className="mt-3 rounded-lg bg-[#143087] px-4 py-2 text-white hover:bg-[#0F2466]"
            >
              {t('insights_try_again', 'Try again')}
            </button>
          ) : null}
        </Notice>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="@container space-y-6">
      {filters}
      {query.isFetching ? (
        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
          <Loader size="sm" />
          {t('insights_refreshing', 'Refreshing…')}
        </div>
      ) : null}
      {children(data)}
    </div>
  );
}

/** Small caption: "Period 2026-08-22 → 2026-09-20 (Asia/Riyadh)". */
export function PeriodCaption({
  period,
}: {
  period?: { from: string; to: string; timezone: string };
}) {
  const { t } = useTranslation('insights');

  if (!period) return null;

  return (
    <p className="text-xs text-gray-500 dark:text-gray-400">
      {t('insights_period', 'Period')}: {period.from} {localeRangeArrow()} {period.to} ({period.timezone})
    </p>
  );
}
