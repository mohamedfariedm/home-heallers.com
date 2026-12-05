import type { Rate, RateOrNote } from '@/types/insights';

export const MAX_RANGE_DAYS = 366;
export const DEFAULT_RANGE_DAYS = 30;

const EM_DASH = '—';

/** 0.4213 → "42.1%". null/undefined → "—". */
export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return EM_DASH;
  return `${(value * 100).toFixed(digits)}%`;
}

/** { low: 0.31, high: 0.54 } → "31.0–54.0%". null when no interval. */
export function formatInterval(
  low: number | null | undefined,
  high: number | null | undefined,
  digits = 1
): string | null {
  if (low === null || low === undefined || high === null || high === undefined) return null;
  return `${(low * 100).toFixed(digits)}–${(high * 100).toFixed(digits)}%`;
}

export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return EM_DASH;
  return value.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatMoney(value: number | null | undefined): string {
  return formatNumber(value, 2);
}

/** True when the object is a numeric Rate (not the "too few mature patients" note variant). */
export function isRate(value: RateOrNote | null | undefined): value is Rate {
  return Boolean(value) && typeof (value as Rate).rate === 'number';
}

/** snake_case / kebab-case code → "Snake case". Fallback label for unknown API codes. */
export function humanize(code: string | null | undefined): string {
  if (!code) return EM_DASH;
  const spaced = String(code).replace(/[_-]+/g, ' ').trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Last `days` days including today, as yyyy-MM-dd. */
export function lastDaysRange(days = DEFAULT_RANGE_DAYS, now = new Date()) {
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const from = new Date(to);
  from.setDate(from.getDate() - (days - 1));
  return { from: toIsoDate(from), to: toIsoDate(to) };
}

/** Whole days between two yyyy-MM-dd strings (to - from). NaN when invalid. */
export function daysBetween(from: string, to: string): number {
  const a = new Date(`${from}T00:00:00`).getTime();
  const b = new Date(`${to}T00:00:00`).getTime();
  return Math.round((b - a) / 86_400_000);
}

export type RangeError = 'order' | 'too_long' | null;

export function validateRange(from?: string, to?: string): RangeError {
  if (!from || !to) return null;
  const diff = daysBetween(from, to);
  if (Number.isNaN(diff)) return null;
  if (diff < 0) return 'order';
  if (diff > MAX_RANGE_DAYS) return 'too_long';
  return null;
}

/** "42.1% (31.0–54.0%) · n=120" as plain text (tooltips, a11y labels, tests). */
export function describeRate(rate: Rate | null | undefined): string {
  if (!rate || rate.rate === null) return EM_DASH;
  const interval = formatInterval(rate.low, rate.high);
  return `${formatPercent(rate.rate)}${interval ? ` (${interval})` : ''} · n=${rate.n}`;
}
