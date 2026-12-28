'use client';

import { useTranslation } from 'react-i18next';
import Spinner from '@/components/ui/spinner';
import { useSupportTicketActivities } from '@/framework/support-tickets';
import { activityText } from '../activity';
import { formatDateTime } from '../utils';

/** What was done on the ticket and by whom, newest first. Internal: the customer never sees it. */
export default function TicketActivityLog({ ticketId, poll }: { ticketId: number; poll?: boolean }) {
  const { t, i18n } = useTranslation();
  const query = useSupportTicketActivities(ticketId, { poll });
  const activities = query.data?.pages.flatMap((page) => page.activities) ?? [];

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4" data-testid="ticket-activity-log">
      <h4 className="mb-3 text-sm font-semibold text-gray-900">{t('st_activity_log')}</h4>

      {query.isLoading ? (
        <div className="flex justify-center py-3">
          <Spinner className="h-5 w-5" />
        </div>
      ) : query.isError && activities.length === 0 ? (
        <p className="text-sm text-gray-500">
          {t('st_activity_error')}{' '}
          <button type="button" className="text-primary hover:underline" onClick={() => query.refetch()}>
            {t('st_retry')}
          </button>
        </p>
      ) : activities.length === 0 ? (
        <p className="text-sm text-gray-500">{t('st_activity_empty')}</p>
      ) : (
        <ol className="max-h-80 space-y-3 overflow-y-auto border-s border-gray-200 ps-3">
          {activities.map((activity) => (
            <li key={activity.id} className="text-sm">
              <p className="break-words text-gray-800">{activityText(t, activity)}</p>
              {activity.properties.note && (
                <p className="mt-0.5 whitespace-pre-wrap break-words text-xs text-gray-600">
                  {t('st_assign_note')}: {activity.properties.note}
                </p>
              )}
              <time className="text-xs text-gray-500" dateTime={activity.created_at ?? undefined}>
                {formatDateTime(activity.created_at, i18n.language)}
              </time>
            </li>
          ))}
        </ol>
      )}

      {query.hasNextPage && (
        <button
          type="button"
          className="mt-3 text-xs text-primary hover:underline disabled:opacity-50"
          disabled={query.isFetchingNextPage}
          onClick={() => query.fetchNextPage()}
        >
          {t('st_load_older')}
        </button>
      )}
    </div>
  );
}
