import type { TFunction } from 'i18next';
import type {
  SupportChannel,
  SupportMessage,
  SupportTicket,
  SupportTicketGuest,
  SupportTicketStage,
} from '@/types/support-tickets';

/**
 * Names coming from the API can be a plain string, a `{ ar, en }` object, or that same
 * object serialized as a JSON string. Always returns plain text for the given language.
 */
export function localizedName(value: unknown, lang?: string | null): string {
  if (value === null || value === undefined) return '';
  let parsed: unknown = value;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!(trimmed.startsWith('{') && trimmed.endsWith('}'))) return trimmed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return trimmed;
    }
  }
  if (parsed && typeof parsed === 'object') {
    const map = parsed as Record<string, unknown>;
    const key = (lang ?? '').toLowerCase().startsWith('ar') ? 'ar' : 'en';
    const other = key === 'ar' ? 'en' : 'ar';
    for (const k of [key, other]) {
      const v = map[k];
      if (typeof v === 'string' && v.trim()) return v.trim();
    }
    const first = Object.values(map).find((v) => typeof v === 'string' && v.trim());
    return typeof first === 'string' ? first.trim() : '';
  }
  return String(parsed);
}

export const STAGE_COLORS: Record<SupportTicketStage, string> = {
  new: 'bg-blue-100 text-blue-800',
  in_progress: 'bg-amber-100 text-amber-800',
  resolved: 'bg-green-100 text-green-800',
};

export function stageLabel(t: TFunction, stage: SupportTicketStage) {
  return t(`st_stage_${stage}`);
}

export function ticketTitle(t: TFunction, ticket: Pick<SupportTicket, 'number'>) {
  return t('st_ticket_no', { number: ticket.number });
}

export function formatDateTime(value: string | null | undefined, locale: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function formatRelative(value: string | null | undefined, locale: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.round((date.getTime() - Date.now()) / 1000);
  const abs = Math.abs(diffSec);
  const rtf = new Intl.RelativeTimeFormat(locale === 'ar' ? 'ar' : 'en', { numeric: 'auto' });
  if (abs < 60) return rtf.format(diffSec, 'second');
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour');
  if (abs < 86400 * 7) return rtf.format(Math.round(diffSec / 86400), 'day');
  return formatDateTime(value, locale);
}

export function formatTime(value: string | null | undefined, locale: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDuration(seconds?: number | null) {
  if (!seconds || seconds < 0) return '';
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function messageBody(message: SupportMessage, locale: string) {
  if (message.is_system && message.body_translations) {
    const lang = locale === 'ar' ? 'ar' : 'en';
    return message.body_translations[lang] || message.body || '';
  }
  return message.body || '';
}

export function parseLocation(body: string | null) {
  if (!body) return null;
  const [lat, lng] = body.split(',').map((part) => Number(part.trim()));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

/** Merge message lists by id (newer copies, e.g. tombstones, win) and sort oldest first. */
export function mergeMessages(current: SupportMessage[], incoming: SupportMessage[]) {
  const byId = new Map<number, SupportMessage>();
  current.forEach((m) => byId.set(m.id, m));
  incoming.forEach((m) => byId.set(m.id, { ...byId.get(m.id), ...m }));
  return Array.from(byId.values()).sort((a, b) => a.id - b.id);
}

export function newClientMessageId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/* ------------------------- Website visitor helpers ------------------------- */

/** A visitor ticket has no client account (`client.id` is null). */
export function isGuestTicket(ticket: Pick<SupportTicket, 'is_guest' | 'client'>) {
  return ticket.is_guest === true || ticket.client?.is_guest === true;
}

export function channelLabel(t: TFunction, channel: SupportChannel | null | undefined) {
  if (channel === 'website') return t('st_channel_website');
  if (channel === 'mobile') return t('st_channel_mobile');
  return '';
}

/** Visitors count as online when a request arrived in the last 2 minutes. */
export const GUEST_ONLINE_WINDOW_MS = 2 * 60 * 1000;

export type GuestPresence = 'online' | 'away' | 'ended' | 'expired' | 'linked';

export function guestPresence(guest: SupportTicketGuest | null | undefined, now = Date.now()): GuestPresence | null {
  if (!guest) return null;
  if (guest.session_status === 'ended') return 'ended';
  if (guest.session_status === 'expired') return 'expired';
  if (guest.session_status === 'linked') return 'linked';
  const seen = guest.last_seen_at ? Date.parse(guest.last_seen_at) : NaN;
  return Number.isFinite(seen) && now - seen <= GUEST_ONLINE_WINDOW_MS ? 'online' : 'away';
}

/** Only http(s) links from visitor input are ever rendered as links. */
export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Digits only, so the value is safe inside `https://wa.me/{number}`. */
export function whatsappDigits(value: string | null | undefined): string | null {
  const digits = (value ?? '').replace(/\D/g, '');
  return digits.length >= 8 ? digits : null;
}

/** Keeps characters valid in a `tel:` link. */
export function telHref(value: string | null | undefined): string | null {
  const cleaned = (value ?? '').replace(/[^\d+]/g, '');
  return cleaned.replace(/\D/g, '').length >= 5 ? `tel:${cleaned}` : null;
}

/** Apply a partial ticket (action response, realtime) and keep fields it does not carry, such as `related`. */
export function mergeTicket(prev: SupportTicket | undefined, next: Partial<SupportTicket>): SupportTicket {
  const merged = { ...(prev ?? {}), ...next } as SupportTicket;
  if (prev?.related && next.related == null) merged.related = prev.related;
  // Realtime payloads carry latest_context but not the history: add a new visit to it.
  const latest = next.latest_context;
  if (latest && merged.context_history && !merged.context_history.some((c) => c.id === latest.id)) {
    merged.context_history = [...merged.context_history, latest];
  }
  return merged;
}
