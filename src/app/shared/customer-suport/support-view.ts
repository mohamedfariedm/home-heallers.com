import { ensureDefaultDateParams } from '@/utils/default-date-range';

export type CustomerSupportView = 'table' | 'kanban' | 'never_followed_up';

export const VIEW_PARAM = 'view';

/** Backend flag: open leads with no follow-up yet, the condition the card counts on. */
export const NEVER_FOLLOWED_UP_PARAM = 'never_followed_up';

export const NEVER_FOLLOWED_UP_PAGE_SIZE = 25;

type ReadableParams = { get: (key: string) => string | null; toString: () => string };

export function resolveCustomerSupportView(value: string | null): CustomerSupportView {
  return value === 'table' || value === 'never_followed_up' ? value : 'kanban';
}

export function parseSafePage(value: string | null): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

/**
 * API query of the "Never Followed Up" tab. It keeps every page filter (and the
 * same default dates as the kanban), so its total equals the card.
 */
export function buildNeverFollowedUpQuery(
  searchParams: ReadableParams,
  type: string,
  now?: Date
): string {
  const params = new URLSearchParams(searchParams.toString());
  params.delete(VIEW_PARAM);
  params.set('page', String(parseSafePage(searchParams.get('page'))));
  params.set('limit', String(NEVER_FOLLOWED_UP_PAGE_SIZE));
  params.set('type', type);
  params.set(NEVER_FOLLOWED_UP_PARAM, '1');
  ensureDefaultDateParams(params, { mode: 'monthToDate', now });
  return params.toString();
}

/** Turns the card's drill-down params into "open the tab with the same filters". */
export function toNeverFollowedUpTabParams(params: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams(params.toString());
  // The tab adds the flag itself, so other tabs do not inherit it.
  next.delete(NEVER_FOLLOWED_UP_PARAM);
  next.set(VIEW_PARAM, 'never_followed_up');
  return next;
}

/** Whole days and hours between `from` and `now`; null when the date is missing or invalid. */
export function elapsedDaysHours(
  from: string | null | undefined,
  now: Date = new Date()
): { days: number; hours: number } | null {
  const start = from ? new Date(from).getTime() : NaN;
  if (Number.isNaN(start)) return null;
  const totalHours = Math.max(0, Math.floor((now.getTime() - start) / 3_600_000));
  return { days: Math.floor(totalHours / 24), hours: totalHours % 24 };
}
