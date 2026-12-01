'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { PiPhoneCallBold, PiWhatsappLogoBold, PiWarningBold } from 'react-icons/pi';
import cn from '@/utils/class-names';
import { routes } from '@/config/routes';
import type { SupportTicket } from '@/types/support-tickets';
import {
  formatDateTime,
  formatRelative,
  guestPresence,
  localizedName,
  safeHttpUrl,
  telHref,
  whatsappDigits,
} from '../utils';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-sm">
      <span className="shrink-0 text-gray-500">{label}</span>
      <span className="min-w-0 break-words text-end font-medium text-gray-800">{children}</span>
    </div>
  );
}

/** External visitor-supplied URL. Rendered as text; linked only when it is http(s). */
function ExternalUrl({ value }: { value: string | null | undefined }) {
  if (!value) return <>—</>;
  const href = safeHttpUrl(value);
  if (!href) return <span dir="ltr">{value}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="break-all text-primary hover:underline"
      dir="ltr"
    >
      {value}
    </a>
  );
}

/** Re-render every 30 s so the 2-minute online window stays accurate. */
function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

const PRESENCE_STYLE: Record<string, string> = {
  online: 'bg-green-100 text-green-800',
  away: 'bg-amber-100 text-amber-800',
  ended: 'bg-gray-200 text-gray-700',
  expired: 'bg-gray-200 text-gray-700',
  linked: 'bg-blue-100 text-blue-800',
};

export default function VisitorPanel({ ticket }: { ticket: SupportTicket }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const now = useNow();
  const guest = ticket.guest ?? null;
  const presence = guestPresence(guest, now);
  const client = ticket.client;

  const name = localizedName(guest?.name, lang) || localizedName(client?.name, lang) || t('st_visitor');
  const phone = guest?.phone || client?.mobile || null;
  const wa = whatsappDigits(client?.whatsapp_number);
  const tel = telHref(client?.mobile || phone);
  const utm = guest?.utm ? Object.entries(guest.utm).filter(([, v]) => v) : [];
  const related = ticket.related;
  const showContact = presence !== 'online' && (wa || tel);

  return (
    <>
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <h4 className="mb-2 text-sm font-semibold text-gray-900">{t('st_visitor_info')}</h4>
        <Row label={t('st_name')}>{name}</Row>
        <Row label={t('st_mobile')}>
          <span dir="ltr">{phone ?? '—'}</span>
        </Row>
        <Row label={t('st_app_language')}>{client?.locale?.toUpperCase() ?? '—'}</Row>

        {presence && (
          <>
            <Row label={t('st_visitor_presence')}>
              <span
                className={cn('rounded-full px-2 py-0.5 text-xs', PRESENCE_STYLE[presence])}
                data-testid="visitor-presence"
              >
                {presence === 'online'
                  ? t('st_visitor_online')
                  : presence === 'away'
                    ? t('st_visitor_last_seen', { time: formatRelative(guest?.last_seen_at, lang) || '—' })
                    : t(`st_visitor_${presence}_label`)}
              </span>
            </Row>
            {guest?.last_seen_at && <Row label={t('st_visitor_last_seen_at')}>{formatDateTime(guest.last_seen_at, lang)}</Row>}
            <Row label={t('st_visitor_session')}>{t(`st_session_${guest?.session_status}`)}</Row>
            {presence !== 'online' && (
              <p className="mt-1 rounded-md bg-gray-50 p-2 text-xs text-gray-600">
                {t(`st_visitor_hint_${presence}`)}
              </p>
            )}
          </>
        )}

        {guest?.started_at && <Row label={t('st_visitor_started_at')}>{formatDateTime(guest.started_at, lang)}</Row>}
        <Row label={t('st_visitor_page')}>
          <ExternalUrl value={guest?.page_url} />
        </Row>
        <Row label={t('st_visitor_referrer')}>
          <ExternalUrl value={guest?.referrer} />
        </Row>
        {utm.length > 0 && (
          <Row label={t('st_visitor_utm')}>
            <span dir="ltr" className="inline-flex flex-wrap justify-end gap-1">
              {utm.map(([k, v]) => (
                <span key={k} className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-normal">
                  {k}: {String(v)}
                </span>
              ))}
            </span>
          </Row>
        )}

        {showContact && (
          <div className="mt-3 flex flex-wrap gap-2">
            {wa && (
              <a
                href={`https://wa.me/${wa}`}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#25D366] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
              >
                <PiWhatsappLogoBold className="h-4 w-4" />
                {t('st_whatsapp')}
              </a>
            )}
            {tel && (
              <a
                href={tel}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
              >
                <PiPhoneCallBold className="h-4 w-4" />
                {t('st_call')}
              </a>
            )}
          </div>
        )}

        {client?.guest_id ? (
          <Link
            href={routes.supportTickets.guestHistory(client.guest_id)}
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
          >
            {t('st_previous_tickets')}
          </Link>
        ) : null}
      </div>

      {related && (related.matched_clients.length > 0 || related.guest_tickets.length > 0) && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <h4 className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-amber-900">
            <PiWarningBold className="h-4 w-4" />
            {t('st_related_title')}
          </h4>
          <p className="mb-2 text-xs text-amber-900">{t('st_related_warning')}</p>

          {related.matched_clients.length > 0 && (
            <div className="mb-2">
              <div className="mb-1 text-xs font-semibold text-gray-700">{t('st_related_accounts')}</div>
              <ul className="space-y-1">
                {related.matched_clients.map((c) => (
                  <li key={c.id} className="rounded bg-white px-2 py-1 text-sm">
                    <span className="font-medium text-gray-800">{localizedName(c.name, lang) || '—'}</span>
                    {c.mobile && (
                      <span className="ms-2 text-xs text-gray-500" dir="ltr">
                        {c.mobile}
                      </span>
                    )}
                    <span className="ms-2 rounded-full bg-amber-100 px-1.5 text-[10px] text-amber-800">
                      {t('st_unverified')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {related.guest_tickets.length > 0 && (
            <div>
              <div className="mb-1 text-xs font-semibold text-gray-700">{t('st_related_guest_tickets')}</div>
              <ul className="space-y-1">
                {related.guest_tickets.map((g) => (
                  <li key={g.id}>
                    <Link
                      href={routes.supportTickets.detail(g.id)}
                      className="flex items-center justify-between rounded bg-white px-2 py-1 text-sm hover:bg-gray-50"
                    >
                      <span>{t('st_ticket_no', { number: g.number })}</span>
                      <span className="text-xs text-gray-500">
                        {g.status === 'open' ? t('st_status_open') : t('st_status_closed')} ·{' '}
                        {formatDateTime(g.created_at, lang)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </>
  );
}
