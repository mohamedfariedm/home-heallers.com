'use client';

import { useTranslation } from 'react-i18next';
import { PiDeviceMobileDuotone, PiGlobeDuotone, PiUserFocusDuotone } from 'react-icons/pi';
import cn from '@/utils/class-names';
import type { SupportTicket } from '@/types/support-tickets';
import { channelLabel, isGuestTicket } from '../utils';

/**
 * Website / Mobile chip for the channel the ticket was opened from, a "now on ..."
 * hint when the customer last wrote from the other channel, and a Visitor chip for
 * tickets without an account.
 */
export default function TicketChannelBadges({
  ticket,
  className,
}: {
  ticket: Pick<SupportTicket, 'channel' | 'last_client_channel' | 'is_guest' | 'client'>;
  className?: string;
}) {
  const { t } = useTranslation();
  const channel = ticket.channel ?? 'mobile';
  const last = ticket.last_client_channel;
  const guest = isGuestTicket(ticket);

  return (
    <>
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
          channel === 'website' ? 'bg-teal-100 text-teal-800' : 'bg-indigo-100 text-indigo-800',
          className
        )}
        title={t('st_channel_opened_from')}
      >
        {channel === 'website' ? (
          <PiGlobeDuotone className="h-3.5 w-3.5" />
        ) : (
          <PiDeviceMobileDuotone className="h-3.5 w-3.5" />
        )}
        {channelLabel(t, channel)}
      </span>
      {last && last !== channel && (
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
          {t('st_now_on', { channel: channelLabel(t, last) })}
        </span>
      )}
      {guest && (
        <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-800">
          <PiUserFocusDuotone className="h-3.5 w-3.5" />
          {t('st_visitor')}
        </span>
      )}
    </>
  );
}
