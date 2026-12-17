'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { PiCaretDownBold, PiMapTrifoldDuotone } from 'react-icons/pi';
import cn from '@/utils/class-names';
import { routes } from '@/config/routes';
import type { SupportTicket, SupportTicketContext } from '@/types/support-tickets';
import { formatDateTime, safeHttpUrl } from '../utils';
import {
  cameBackFromElsewhere,
  contextLabel,
  contextSummary,
  deviceSummary,
  extraEntries,
  hasContextDetails,
  humanizeContextName,
} from '../context';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-sm">
      <span className="shrink-0 text-gray-500">{label}</span>
      <span className="min-w-0 break-words text-end font-medium text-gray-800">{children}</span>
    </div>
  );
}

function ticketsFilterHref(key: string, id: number) {
  return `${routes.supportTickets.index}?tab=all&${key}=${id}`;
}

function EntityRow({
  label,
  entity,
  href,
  filterKey,
}: {
  label: string;
  entity: { id: number; name: string | null } | null;
  href?: string;
  filterKey: string;
}) {
  const { t } = useTranslation();
  if (!entity) return null;
  const name = entity.name || `#${entity.id}`;
  return (
    <Row label={label}>
      <span className="flex flex-col items-end gap-0.5">
        {href ? (
          <Link href={href} className="text-primary hover:underline">
            {name}
          </Link>
        ) : (
          <span>{name}</span>
        )}
        <Link
          href={ticketsFilterHref(filterKey, entity.id)}
          className="text-xs font-normal text-gray-500 hover:text-primary hover:underline"
        >
          {t('st_ctx_related_tickets')}
        </Link>
      </span>
    </Row>
  );
}

/** Full details of one visit. */
function ContextDetails({ context }: { context: SupportTicketContext }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const reservation = context.reservation;
  const extra = extraEntries(context);
  const device = deviceSummary(context);
  const pageHref = safeHttpUrl(context.page_url);

  const screen = contextLabel(t, 'screen', context.screen, context.screen_label);
  const action = contextLabel(t, 'action', context.action, context.action_label);
  const entry = contextLabel(t, 'entry_point', context.entry_point, context.entry_point_label);

  return (
    <div data-testid="support-context-details">
      {screen && <Row label={t('st_ctx_screen')}>{screen}</Row>}
      {action && <Row label={t('st_ctx_action')}>{action}</Row>}
      {entry && <Row label={t('st_ctx_entry_point')}>{entry}</Row>}

      <EntityRow
        label={t('st_ctx_doctor')}
        entity={context.doctor}
        href={context.doctor ? routes.doctors.detail(context.doctor.id) : undefined}
        filterKey="doctor_id"
      />
      <EntityRow label={t('st_ctx_service')} entity={context.service} filterKey="service_id" />
      <EntityRow label={t('st_ctx_package')} entity={context.package} filterKey="package_id" />
      <EntityRow label={t('st_ctx_category')} entity={context.category} filterKey="category_id" />
      {context.city && <Row label={t('st_ctx_city')}>{context.city.name || `#${context.city.id}`}</Row>}

      {reservation && (
        <Row label={t('st_ctx_reservation')}>
          <span className="flex flex-col items-end gap-0.5">
            <span dir="ltr">#{reservation.id}</span>
            {reservation.exists ? (
              <span className="text-xs font-normal text-gray-600">
                {[
                  reservation.status && humanizeContextName(reservation.status),
                  reservation.payment_status && humanizeContextName(reservation.payment_status),
                  reservation.payment_method && humanizeContextName(reservation.payment_method),
                  reservation.total_amount != null && `${reservation.total_amount} ${t('st_ctx_currency')}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            ) : (
              <span className="text-xs font-normal text-gray-500">{t('st_ctx_reservation_deleted')}</span>
            )}
            <Link
              href={ticketsFilterHref('reservation_id', reservation.id)}
              className="text-xs font-normal text-gray-500 hover:text-primary hover:underline"
            >
              {t('st_ctx_related_tickets')}
            </Link>
          </span>
        </Row>
      )}

      {extra.length > 0 && (
        <Row label={t('st_ctx_extra')}>
          <span dir="ltr" className="inline-flex flex-wrap justify-end gap-1">
            {extra.map(([key, value]) => (
              <span key={key} className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-normal">
                {key}: {value}
              </span>
            ))}
          </span>
        </Row>
      )}

      {context.page_url && (
        <Row label={t('st_ctx_page')}>
          {pageHref ? (
            <a
              href={pageHref}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="break-all text-primary hover:underline"
              dir="ltr"
            >
              {context.page_url}
            </a>
          ) : (
            <span dir="ltr">{context.page_url}</span>
          )}
        </Row>
      )}

      {device && (
        <Row label={t('st_ctx_device')}>
          <span dir="ltr">{device}</span>
        </Row>
      )}

      {context.at && <Row label={t('st_ctx_at')}>{formatDateTime(context.at, lang)}</Row>}
    </div>
  );
}

function Timeline({ history }: { history: SupportTicketContext[] }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  if (history.length < 2) return null;

  return (
    <div className="mt-3 border-t border-gray-100 pt-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-sm font-medium text-gray-700"
      >
        {t('st_ctx_visits', { count: history.length })}
        <PiCaretDownBold className={cn('h-3.5 w-3.5 transition', open && 'rotate-180')} />
      </button>
      {open && (
        <ol className="mt-2 space-y-2 border-s border-gray-200 ps-3" data-testid="support-context-timeline">
          {history.map((visit) => {
            const expanded = expandedId === visit.id;
            return (
              <li key={visit.id} className="relative">
                <span
                  className={cn(
                    'absolute -start-[17px] top-1.5 h-2 w-2 rounded-full',
                    visit.is_origin ? 'bg-primary' : 'bg-gray-300'
                  )}
                />
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : visit.id)}
                  className="w-full text-start"
                >
                  <span className="block text-xs text-gray-500">
                    {formatDateTime(visit.at, i18n.language)}
                    {visit.is_origin && (
                      <span className="ms-1.5 rounded-full bg-primary-lighter/50 px-1.5 text-[10px] text-primary">
                        {t('st_ctx_ticket_opened')}
                      </span>
                    )}
                  </span>
                  <span className="block text-sm text-gray-800">
                    {contextSummary(t, visit) ?? t('st_ctx_unknown')}
                  </span>
                </button>
                {expanded && (
                  <div className="mt-1 rounded-md bg-gray-50 px-2">
                    <ContextDetails context={visit} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

/** "Opened from" card on the ticket side panel. */
export default function TicketContextPanel({ ticket }: { ticket: SupportTicket }) {
  const { t, i18n } = useTranslation();
  const origin = ticket.context ?? null;
  const latest = ticket.latest_context ?? null;
  const history = ticket.context_history ?? [];
  const cameBack = cameBackFromElsewhere(origin, latest);

  if (!hasContextDetails(origin) && !cameBack && history.length < 2) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-4" data-testid="support-context-panel">
        <h4 className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">
          <PiMapTrifoldDuotone className="h-4 w-4" />
          {t('st_ctx_title')}
        </h4>
        <p className="mt-1 text-sm text-gray-500">{t('st_ctx_unknown')}</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4" data-testid="support-context-panel">
      <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-900">
        <PiMapTrifoldDuotone className="h-4 w-4" />
        {t('st_ctx_title')}
      </h4>

      {cameBack && latest && (
        <div className="mb-2 rounded-md bg-blue-50 p-2 text-xs text-blue-900" data-testid="support-context-latest">
          <span className="font-semibold">{t('st_ctx_last_opened_from')}: </span>
          {contextSummary(t, latest) ?? t('st_ctx_unknown')}
          {latest.at && <span className="ms-1 text-blue-700">({formatDateTime(latest.at, i18n.language)})</span>}
        </div>
      )}

      {origin && hasContextDetails(origin) ? (
        <ContextDetails context={origin} />
      ) : (
        <p className="text-sm text-gray-500">{t('st_ctx_unknown')}</p>
      )}

      <Timeline history={history} />
    </div>
  );
}
