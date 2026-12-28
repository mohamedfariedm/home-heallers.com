'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import {
  PiImageDuotone,
  PiMapPinDuotone,
  PiMapTrifoldDuotone,
  PiMicrophoneDuotone,
  PiPhoneDuotone,
  PiUserCircleDuotone,
} from 'react-icons/pi';
import cn from '@/utils/class-names';
import { routes } from '@/config/routes';
import type { SupportTicket } from '@/types/support-tickets';
import {
  STAGE_COLORS,
  formatDateTime,
  formatRelative,
  isGuestTicket,
  localizedName,
  stageLabel,
  ticketTitle,
} from '../utils';
import TicketChannelBadges from '../thread/channel-badges';
import { contextSummary } from '../context';

const STAGE_DOTS: Record<string, string> = {
  new: 'bg-blue-500',
  in_progress: 'bg-amber-500',
  resolved: 'bg-green-500',
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts
    .slice(0, 2)
    .map((p) => p.charAt(0))
    .join('')
    .toUpperCase();
}

function LastMessagePreview({ ticket, unread }: { ticket: SupportTicket; unread: boolean }) {
  const { t } = useTranslation();
  const last = ticket.last_message;
  if (!last) return <span className="italic text-gray-400">{t('st_no_messages')}</span>;

  const fromClient = last.sender_type === 'client';
  const prefix = fromClient ? t('st_preview_client') : t('st_preview_support');
  let content: React.ReactNode = last.preview;
  if (last.is_deleted) {
    content = <span className="italic text-gray-400">{t('st_message_deleted')}</span>;
  } else if (last.type === 'image') {
    content = (
      <span className="inline-flex items-center gap-1">
        <PiImageDuotone className="h-4 w-4" />
        {t('st_type_image')}
      </span>
    );
  } else if (last.type === 'voice') {
    content = (
      <span className="inline-flex items-center gap-1">
        <PiMicrophoneDuotone className="h-4 w-4" />
        {t('st_type_voice')}
      </span>
    );
  } else if (last.type === 'location') {
    content = (
      <span className="inline-flex items-center gap-1">
        <PiMapPinDuotone className="h-4 w-4" />
        {t('st_type_location')}
      </span>
    );
  }

  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span
        className={cn(
          'shrink-0 rounded px-1.5 py-px text-[11px] font-semibold uppercase tracking-wide',
          fromClient ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-500'
        )}
      >
        {prefix}
      </span>
      <span className={cn('truncate', unread ? 'font-medium text-gray-900' : 'text-gray-600')}>
        {content}
      </span>
    </span>
  );
}

export default function TicketRow({ ticket }: { ticket: SupportTicket }) {
  const { t, i18n } = useTranslation();
  const unread = ticket.unread_count > 0;
  const closed = ticket.status === 'closed';
  const guest = isGuestTicket(ticket);
  const openedFrom = contextSummary(t, ticket.context);
  const name = localizedName(ticket.client?.name, i18n.language) || '—';
  const updated = formatRelative(ticket.updated_at, i18n.language);

  return (
    <Link
      href={routes.supportTickets.detail(ticket.id)}
      className={cn(
        'group relative flex flex-col gap-3 border-b border-gray-100 px-5 py-4 transition-colors last:border-b-0 hover:bg-gray-50/80',
        'lg:grid lg:grid-cols-[minmax(0,1fr)_200px_150px] lg:items-center lg:gap-6',
        unread && 'bg-blue-50/40 hover:bg-blue-50/70',
        closed && 'opacity-75'
      )}
    >
      {unread && (
        <span className="absolute inset-y-0 start-0 w-1 bg-[#143087]" aria-hidden="true" />
      )}

      {/* Conversation */}
      <div className="flex min-w-0 items-start gap-3.5">
        <span
          className={cn(
            'relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
            guest ? 'bg-orange-100 text-orange-700' : 'bg-[#143087]/10 text-[#143087]'
          )}
          aria-hidden="true"
        >
          {initials(name === '—' ? '' : name)}
          {unread && (
            <span className="absolute -top-0.5 end-0 h-3 w-3 rounded-full border-2 border-white bg-red-500" />
          )}
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span
              className={cn(
                'truncate text-[15px] leading-6 text-gray-900',
                unread ? 'font-bold' : 'font-semibold'
              )}
            >
              {name}
            </span>
            <span className="text-sm tabular-nums text-gray-400" title={ticketTitle(t, ticket)}>
              #{ticket.number}
            </span>
            {ticket.client?.mobile && (
              <span className="inline-flex items-center gap-1 text-sm text-gray-500" dir="ltr">
                <PiPhoneDuotone className="h-3.5 w-3.5" />
                {ticket.client.mobile}
              </span>
            )}
          </div>

          <div className="min-w-0 text-sm leading-6">
            <LastMessagePreview ticket={ticket} unread={unread} />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
                STAGE_COLORS[ticket.stage] ?? 'bg-gray-100 text-gray-700'
              )}
            >
              <span className={cn('h-1.5 w-1.5 rounded-full', STAGE_DOTS[ticket.stage] ?? 'bg-gray-400')} />
              {stageLabel(t, ticket.stage)}
            </span>
            {closed && (
              <span className="rounded-full bg-gray-200 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                {t('st_status_closed')}
              </span>
            )}
            {ticket.close_requested && !closed && (
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-700">
                {t('st_close_requested')}
              </span>
            )}
            <TicketChannelBadges ticket={ticket} />
            {ticket.client_messages_count === 0 && (
              <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-500">
                {t('st_no_client_messages')}
              </span>
            )}
            {openedFrom && (
              <span
                className="inline-flex min-w-0 max-w-full items-center gap-1 text-xs text-gray-500 sm:max-w-md"
                data-testid="ticket-opened-from"
                title={openedFrom}
              >
                <PiMapTrifoldDuotone className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                <span className="shrink-0">{t('st_ctx_opened_from')}:</span>
                <span className="truncate font-medium text-gray-700">{openedFrom}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Assignee + last activity (stacked side by side on small screens) */}
      <div className="flex items-center justify-between gap-4 sm:ps-[58px] lg:contents">
        <div
          className={cn(
            'flex min-w-0 items-center gap-2 text-sm',
            ticket.assignee ? 'text-gray-700' : 'italic text-gray-400'
          )}
          title={t('st_assignee')}
        >
          <PiUserCircleDuotone className="h-5 w-5 shrink-0 text-gray-400" />
          <span className="truncate">{ticket.assignee?.name ?? t('st_unassigned')}</span>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 lg:flex-col lg:items-end lg:gap-1.5">
          <span
            className={cn('whitespace-nowrap text-sm', unread ? 'font-semibold text-gray-900' : 'text-gray-500')}
            title={formatDateTime(ticket.updated_at, i18n.language)}
          >
            {updated}
          </span>
          {unread && (
            <span
              className="flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#143087] px-2 text-xs font-bold text-white"
              title={t('st_unread_badge', { count: ticket.unread_count })}
            >
              {ticket.unread_count}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
