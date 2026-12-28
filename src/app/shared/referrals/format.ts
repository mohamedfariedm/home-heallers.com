import type { Localized } from '@/types/referrals';

export function isArabic(locale: string | undefined): boolean {
  return (locale || '').toLowerCase().startsWith('ar');
}

export function formatMoney(
  value: string | number | null | undefined,
  locale?: string,
  currency = 'SAR'
): string {
  if (value === null || value === undefined || value === '') return '—';
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  const amount = num.toLocaleString(isArabic(locale) ? 'ar-SA' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const label = currency === 'SAR' && isArabic(locale) ? 'ر.س' : currency;
  return `${amount} ${label}`;
}

export function formatNumber(value: number | null | undefined, locale?: string): string {
  if (value === null || value === undefined) return '—';
  return Number(value).toLocaleString(isArabic(locale) ? 'ar-SA' : 'en-US');
}

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const normalized = value.length === 10 ? `${value}T00:00:00` : value.replace(' ', 'T');
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(
  value: string | null | undefined,
  locale?: string,
  withTime = true
): string {
  // A date alone is the server's date. Converting it to the browser's time zone can show the day before.
  const date = parseDate(withTime ? value : value?.slice(0, 10));
  if (!date) return '—';
  return date.toLocaleString(isArabic(locale) ? 'ar-SA' : 'en-GB', {
    dateStyle: 'medium',
    ...(withTime ? { timeStyle: 'short' as const } : {}),
  });
}

export function localized(value: Localized | null | undefined, locale?: string): string {
  if (!value) return '';
  return (isArabic(locale) ? value.ar || value.en : value.en || value.ar) || '';
}

/**
 * A customer's or specialist's name. The API sends it either as text or as `{ar, en}`
 * (translatable names), so never render it directly.
 */
export function personName(value: string | Localized | null | undefined, locale?: string): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') return localized(value, locale);
  return String(value);
}

/** `YYYY-MM-DD` for a date input, in local time. */
export function toDateInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The ISO date part of an API timestamp, for a date input. */
export function apiDateToInput(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : '';
}

/** `YYYY-MM` of the previous month: the period the monthly job makes. */
export function previousPeriod(now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function buildQuery(values: Record<string, string | number | null | undefined>): string {
  const query = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') query.set(key, String(value));
  });
  return query.toString();
}
