import type { TFunction } from 'i18next';
import type { SupportTicketContext } from '@/types/support-tickets';

/** Known values (backend `support.context.*`). The app may send others: they are shown as sent. */
export const CONTEXT_SCREENS = [
  'home',
  'categories',
  'category_details',
  'services',
  'service_details',
  'packages',
  'package_details',
  'offers',
  'doctors',
  'doctor_search',
  'doctor_details',
  'favourite_doctors',
  'booking_form',
  'booking_summary',
  'payment',
  'payment_result',
  'reservations',
  'reservation_details',
  'reservation_review',
  'invoice',
  'reports',
  'wallet',
  'wallet_charge',
  'exercise_programs',
  'exercise_program_details',
  'notifications',
  'profile',
  'addresses',
  'settings',
  'faqs',
  'news',
  'support_menu',
  'other',
] as const;

export const CONTEXT_ACTIONS = [
  'browsing',
  'booking',
  'payment',
  'wallet_charge',
  'reservation_follow_up',
  'reschedule',
  'cancellation',
  'exercise',
  'account',
  'other',
] as const;

export const CONTEXT_ENTRY_POINTS = [
  'floating_button',
  'contact_us_menu',
  'profile_menu',
  'screen_help',
  'payment_error',
  'notification',
  'other',
] as const;

export type ContextKind = 'screen' | 'action' | 'entry_point';

/** List filters that apply to where a ticket was opened from (its origin context). */
export const CONTEXT_FILTER_KEYS = [
  'screen',
  'action',
  'entry_point',
  'doctor_id',
  'category_id',
  'service_id',
  'package_id',
  'reservation_id',
  'city_id',
] as const;

/** Same rule as the backend: lowercase snake_case, starting with a letter. */
export const CONTEXT_NAME_PATTERN = /^[a-z][a-z0-9_]{0,59}$/;

export function humanizeContextName(value: string): string {
  const text = value.replace(/_/g, ' ').trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : value;
}

/**
 * Label in the dashboard's language. Falls back to the API label, then to the
 * humanized raw name (for screens the app added after this release).
 */
export function contextLabel(
  t: TFunction,
  kind: ContextKind,
  value: string | null | undefined,
  apiLabel?: string | null
): string | null {
  if (!value) return null;
  const key = `st_ctx_${kind}_${value}`;
  const translated = t(key);
  if (translated && translated !== key) return translated;
  return apiLabel || humanizeContextName(value);
}

/** The most specific record the customer was on, for one-line summaries. */
export function contextMainRecord(
  t: TFunction,
  context: SupportTicketContext
): string | null {
  if (context.reservation) return t('st_ctx_reservation_no', { id: context.reservation.id });
  const entity = context.doctor ?? context.service ?? context.package ?? context.category;
  if (!entity) return null;
  return entity.name || `#${entity.id}`;
}

/** "Payment result · Dr. Mona" — null when the context says nothing. */
export function contextSummary(
  t: TFunction,
  context: SupportTicketContext | null | undefined
): string | null {
  if (!context) return null;
  const parts = [
    contextLabel(t, 'screen', context.screen, context.screen_label),
    contextMainRecord(t, context),
  ].filter(Boolean);
  if (parts.length === 0 && context.page_url) return context.page_url;
  return parts.length ? parts.join(' · ') : null;
}

/** True when the context carries anything worth showing. */
export function hasContextDetails(context: SupportTicketContext | null | undefined): boolean {
  if (!context) return false;
  return Boolean(
    context.screen ||
      context.action ||
      context.entry_point ||
      context.category ||
      context.service ||
      context.package ||
      context.doctor ||
      context.city ||
      context.reservation ||
      (context.extra && Object.keys(context.extra).length) ||
      context.page_url ||
      (context.device && Object.keys(context.device).length)
  );
}

/** "iOS 17.4 · iPhone 15 Pro · app 3.4.0 (120)" */
export function deviceSummary(context: SupportTicketContext | null | undefined): string | null {
  const device = context?.device;
  if (!device) return null;
  const platform = device.platform === 'ios' ? 'iOS' : device.platform === 'android' ? 'Android' : null;
  const os = [platform, device.os_version].filter(Boolean).join(' ');
  const app = device.app_version
    ? `app ${device.app_version}${device.app_build != null ? ` (${device.app_build})` : ''}`
    : device.app_build != null
      ? `build ${device.app_build}`
      : null;
  const parts = [os || null, device.device_model ?? null, app].filter(Boolean);
  return parts.length ? parts.join(' · ') : null;
}

/** `extra` as display pairs, values stringified (they are customer input: plain text only). */
export function extraEntries(context: SupportTicketContext | null | undefined): [string, string][] {
  if (!context?.extra) return [];
  return Object.entries(context.extra)
    .filter(([, value]) => value !== null && value !== undefined && value !== '')
    .map(([key, value]) => [key, String(value)]);
}

/** True when the customer came back from a different place than where the ticket was opened. */
export function cameBackFromElsewhere(
  origin: SupportTicketContext | null | undefined,
  latest: SupportTicketContext | null | undefined
): boolean {
  return Boolean(latest && latest.id !== origin?.id);
}
