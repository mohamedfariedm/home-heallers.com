'use client';

import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  PiClockBold,
  PiClockCounterClockwise,
  PiEye,
  PiPencilSimple,
  PiWarningBold,
} from 'react-icons/pi';
import AdminPageShell from '@/components/ui/admin-page-shell';
import ControlledTable from '@/components/controlled-table';
import { ActionIcon } from '@/components/ui/action-icon';
import DateCell from '@/components/ui/date-cell';
import Pagination from '@/components/ui/pagination';
import Spinner from '@/components/ui/spinner';
import { usePermissions } from '@/context/PermissionsContext';
import { useCustomerSupport } from '@/framework/customer-suport';
import { useUiString } from '@/hooks/use-ui-string';
import CustomerLookupSearch from '@/app/shared/customer-lookup/customer-lookup-search';
import { useModal } from '@/app/shared/modal-views/use-modal';
import KpiStatCard, { KPI_STAT_GRID_CLASS } from '@/app/shared/kpis/kpi-stat-card';
import { formatSourceCampaign } from '@/app/shared/source-campaign-options';
import type { CustomerSupportStatistics } from '@/types/customer-support-statistics';
import ActivityLogsModal from './activity-logs-modal';
import CustomerSupportHeaderActions from './header-actions';
import { kanbanCardFormula } from './kanban-card-formulas';
import KanbanCardModal from './kanban-card-modal';
import KanbanCardViewModal from './kanban-card-view-modal';
import { formatCommunicationChannelLabel } from './kanban-column-select-options';
import {
  resolveCustomerSupportKanbanPermissions,
  type CustomerSupportKanbanPermissions,
  type CustomerSupportKanbanScope,
} from './permissions';
import {
  buildNeverFollowedUpQuery,
  elapsedDaysHours,
  parseSafePage,
  NEVER_FOLLOWED_UP_PAGE_SIZE,
} from './support-view';

type Props = {
  type: CustomerSupportKanbanScope;
  title: string;
  description?: string;
  icon: React.ReactNode;
  breadcrumb: { name: string; href?: string }[];
};

const statusLabel = (status: string | null | undefined) =>
  status
    ? status
        .trim()
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
    : 'No Status';

/** "Never Followed Up" tab: the numbers, and every open lead behind them. */
export default function NeverFollowedUpView({
  type,
  title,
  description,
  icon,
  breadcrumb,
}: Props) {
  const { permissions } = usePermissions();
  const ui = useUiString();
  const perms = resolveCustomerSupportKanbanPermissions(permissions, type);

  return (
    <AdminPageShell
      title={title}
      description={description}
      icon={icon}
      breadcrumb={breadcrumb}
      maxWidth="full"
      wrapActions
      actions={perms.view ? <CustomerSupportHeaderActions type={type} /> : undefined}
    >
      {perms.view ? (
        <>
          <CustomerLookupSearch className="mb-5" />
          <NeverFollowedUpContent type={type} perms={perms} />
        </>
      ) : (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-600 shadow-sm">
          {ui('You do not have permission to view this page.')}
        </div>
      )}
    </AdminPageShell>
  );
}

function NeverFollowedUpContent({
  type,
  perms,
}: {
  type: CustomerSupportKanbanScope;
  perms: CustomerSupportKanbanPermissions;
}) {
  const ui = useUiString();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const page = parseSafePage(searchParams.get('page'));
  const { data, isLoading, isError } = useCustomerSupport(
    buildNeverFollowedUpQuery(searchParams, type)
  );
  const lastPage = Number(data?.meta?.last_page) || 0;

  const pageHref = (nextPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(nextPage));
    return `${pathname}?${params.toString()}`;
  };

  // The last page can disappear once its leads are followed up.
  const isPastLastPage = lastPage > 0 && page > lastPage;
  useEffect(() => {
    if (isPastLastPage) router.replace(pageHref(lastPage), { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPastLastPage, lastPage]);

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {ui('Could not load the leads. Please try again.')}
      </div>
    );
  }

  const total = Number(data.meta?.total ?? 0);

  return (
    <div className="flex w-full flex-col gap-6">
      <Numbers total={total} statistics={data.statistics} />
      <LeadsTable leads={data.data ?? []} type={type} perms={perms} />
      {total > 0 && (
        <div className="flex w-full justify-center">
          <Pagination
            total={total}
            current={page}
            pageSize={Number(data.meta?.per_page) || NEVER_FOLLOWED_UP_PAGE_SIZE}
            onChange={(nextPage: number) =>
              router.push(pageHref(nextPage), { scroll: false })
            }
            showLessItems
            prevIconClassName="py-0 text-gray-500 !leading-[26px]"
            nextIconClassName="py-0 text-gray-500 !leading-[26px]"
          />
        </div>
      )}
    </div>
  );
}

function Numbers({
  total,
  statistics,
}: {
  total: number;
  statistics?: CustomerSupportStatistics;
}) {
  const ui = useUiString();
  const aging = statistics?.follow_up_aging;
  const statuses = statistics?.by_status ?? [];

  return (
    <div className="space-y-4">
      <div className={KPI_STAT_GRID_CLASS}>
        <KpiStatCard
          title="Never Followed Up"
          value={total}
          icon={PiWarningBold}
          color="orange"
          formula={kanbanCardFormula('Never Followed Up')}
        />
        {aging && (
          <>
            <KpiStatCard
              title="SLA Breach"
              value={aging.sla_breach_count ?? 0}
              icon={PiWarningBold}
              color="red"
              formula={kanbanCardFormula('SLA Breach')}
            />
            <KpiStatCard
              title="Avg Age (hours)"
              value={aging.avg_age_hours ?? 0}
              icon={PiClockBold}
              color="amber"
            />
            {(aging.buckets ?? []).map((bucket) => (
              <KpiStatCard
                key={bucket.bucket}
                title={`${ui('Age')} ${ui(bucket.bucket)}`}
                value={bucket.count}
                icon={PiClockBold}
                color="blue"
              />
            ))}
          </>
        )}
      </div>
      {statuses.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-gray-700">{ui('Status')}:</span>
          {statuses.map((item) => (
            <span
              key={item.status ?? 'null'}
              className="rounded-full border border-gray-200 bg-white px-3 py-1 text-gray-600"
            >
              {ui(statusLabel(item.status))}{' '}
              <b className="text-gray-900">{item.count}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function LeadsTable({
  leads,
  type,
  perms,
}: {
  leads: any[];
  type: CustomerSupportKanbanScope;
  perms: CustomerSupportKanbanPermissions;
}) {
  const ui = useUiString();
  const { openModal } = useModal();

  const text = (value: unknown) =>
    value === null || value === undefined || value === '' ? '—' : String(value);

  const waiting = (createdAt: string | null) => {
    const elapsed = elapsedDaysHours(createdAt);
    if (!elapsed) return '—';
    const hours = `${elapsed.hours} ${ui('Hours Short')}`;
    return elapsed.days > 0 ? `${elapsed.days} ${ui('Days Short')} ${hours}` : hours;
  };

  const columns = [
    {
      title: ui('Name'),
      key: 'name',
      width: 190,
      render: (_: unknown, lead: any) => (
        <div>
          <p className="font-medium text-gray-900">
            {lead.name ||
              [lead.first_name, lead.middle_name, lead.last_name]
                .filter(Boolean)
                .join(' ') ||
              '—'}
          </p>
          <p className="text-xs text-gray-500">#{lead.id}</p>
        </div>
      ),
    },
    {
      title: ui('Actions'),
      key: 'action',
      width: 130,
      render: (_: unknown, lead: any) => (
        <div className="flex items-center gap-2">
          {perms.viewDetails && (
            <ActionIcon
              size="sm"
              variant="outline"
              title={ui('View Details')}
              aria-label={ui('View Details')}
              onClick={() =>
                openModal({
                  view: <KanbanCardViewModal item={lead} canEdit={perms.update} />,
                  customSize: '1000px',
                })
              }
            >
              <PiEye className="h-4 w-4" />
            </ActionIcon>
          )}
          {perms.update && (
            <ActionIcon
              size="sm"
              variant="outline"
              title={ui('Edit')}
              aria-label={ui('Edit')}
              onClick={() =>
                openModal({
                  view: <KanbanCardModal item={lead} canEdit supportType={type} />,
                  customSize: '90vw',
                })
              }
            >
              <PiPencilSimple className="h-4 w-4" />
            </ActionIcon>
          )}
          {perms.viewActivityLogs && (
            <ActionIcon
              size="sm"
              variant="outline"
              title={ui('Activity Logs')}
              aria-label={ui('Activity Logs')}
              onClick={() =>
                openModal({
                  view: (
                    <ActivityLogsModal
                      activityLogs={lead.activity_logs || []}
                      itemName={lead.name}
                    />
                  ),
                  customSize: '900px',
                })
              }
            >
              <PiClockCounterClockwise className="h-4 w-4" />
            </ActionIcon>
          )}
        </div>
      ),
    },
    {
      title: ui('Mobile Phone'),
      dataIndex: 'mobile_phone',
      key: 'mobile_phone',
      width: 150,
      // The backend already masks the number for users who may not see it.
      render: (value: unknown) => <span dir="ltr">{text(value)}</span>,
    },
    {
      title: ui('Status'),
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (value: string) => ui(statusLabel(value)),
    },
    {
      title: ui('Waiting Time'),
      dataIndex: 'created_at',
      key: 'waiting',
      width: 140,
      render: (value: string) => (
        <span className="font-medium text-orange-600">{waiting(value)}</span>
      ),
    },
    {
      title: ui('Created At'),
      dataIndex: 'created_at',
      key: 'created_at',
      width: 160,
      render: (value: string) => <DateCell date={new Date(value)} />,
    },
    {
      title: ui('Assigned To'),
      key: 'assigned_to',
      width: 150,
      render: (_: unknown, lead: any) =>
        lead.assignment?.assigned_to?.name || ui('Unassigned'),
    },
    {
      title: ui('Source Campaign'),
      dataIndex: 'source_campaign',
      key: 'source_campaign',
      width: 150,
      render: (value: string | null) => ui(formatSourceCampaign(value)),
    },
    {
      title: ui('Communication Channel'),
      dataIndex: 'communication_channel',
      key: 'communication_channel',
      width: 150,
      render: (value: string | null) =>
        text(value ? formatCommunicationChannelLabel(value) : null),
    },
    {
      title: ui('Offer'),
      dataIndex: 'offer',
      key: 'offer',
      width: 150,
      render: text,
    },
    {
      title: ui('City'),
      dataIndex: 'city',
      key: 'city',
      width: 120,
      render: text,
    },
    {
      title: ui('Notes'),
      dataIndex: 'notes',
      key: 'notes',
      width: 220,
      render: (value: unknown) => (
        <p className="line-clamp-2" title={value ? String(value) : undefined}>
          {text(value)}
        </p>
      ),
    },
  ];

  return (
    <ControlledTable
      variant="modern"
      data={leads}
      // @ts-ignore rc-table column typing
      columns={columns}
      scroll={{ x: 1800 }}
      className="overflow-hidden rounded-md border border-gray-200 bg-white text-sm shadow-sm"
    />
  );
}
