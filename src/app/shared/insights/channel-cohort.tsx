'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import KpiStatCard, { KPI_STAT_GRID_CLASS } from '@/app/shared/kpis/kpi-stat-card';
import { PiCoinsBold, PiRepeatBold, PiUserPlusBold, PiWalletBold } from 'react-icons/pi';
import { useChannelCohortInsights } from '@/framework/insights';
import cn from '@/utils/class-names';
import type {
  ChannelSummary,
  CohortRow,
  InsightsPeriodParams,
} from '@/types/insights';
import {
  Card,
  DataTable,
  DefinitionsPanel,
  InsightsFilterBar,
  Notice,
  PeriodCaption,
  RateValue,
  ReportShell,
  SuppressedValue,
  defaultPeriod,
  useInsightsAccess,
  type Column,
} from './common';
import { formatMoney, formatNumber, formatPercent } from './format';

/** Money columns are shown only when the API returned them (dashboard.total_revenue). */
function hasMoney(rows: ChannelSummary[]) {
  return rows.some((row) => row.collected_revenue !== undefined);
}

function ChannelTable({ rows, firstHeader }: { rows: ChannelSummary[]; firstHeader: string }) {
  const { t } = useTranslation('insights');
  const money = hasMoney(rows);

  const columns: Column<ChannelSummary>[] = [
    {
      key: 'channel',
      header: firstHeader,
      render: (row) => <span className="font-medium">{row.channel}</span>,
    },
    {
      key: 'new',
      header: t('insights_new_patients', 'New patients'),
      align: 'right',
      render: (row) => (row.suppressed ? <SuppressedValue /> : formatNumber(row.new_patients)),
    },
    {
      key: 'bpp',
      header: t('insights_bookings_per_patient', 'Bookings / patient'),
      align: 'right',
      render: (row) =>
        row.suppressed ? '—' : formatNumber(row.bookings_per_patient ?? null, 2),
    },
    {
      key: 'r30',
      header: t('insights_returned_30', 'Returned in 30 d'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : <RateValue rate={row.returned_30d} />),
    },
    {
      key: 'r60',
      header: t('insights_returned_60', 'Returned in 60 d'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : <RateValue rate={row.returned_60d} />),
    },
    {
      key: 'r90',
      header: t('insights_returned_90', 'Returned in 90 d'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : <RateValue rate={row.returned_90d} />),
    },
    ...(money
      ? ([
          {
            key: 'revenue',
            header: t('insights_collected_revenue', 'Collected revenue'),
            align: 'right',
            render: (row) =>
              row.suppressed || row.collected_revenue === undefined
                ? '—'
                : formatMoney(row.collected_revenue),
          },
          {
            key: 'ltv',
            header: t('insights_ltv', 'LTV to date'),
            align: 'right',
            render: (row) =>
              row.suppressed || row.ltv_to_date === undefined ? '—' : formatMoney(row.ltv_to_date),
          },
          {
            key: 'aov',
            header: t('insights_aov', 'Avg order value'),
            align: 'right',
            render: (row) =>
              row.suppressed || row.avg_order_value === undefined
                ? '—'
                : formatMoney(row.avg_order_value),
          },
        ] as Column<ChannelSummary>[])
      : []),
  ];

  return <DataTable columns={columns} rows={rows} getKey={(row) => row.channel} />;
}

/** Retention heat colour: 0 → very light, 1 → strong. */
function heat(rate: number | null) {
  if (rate === null) return 'bg-gray-50 text-gray-400 dark:bg-gray-800';
  if (rate >= 0.5) return 'bg-[#143087] text-white';
  if (rate >= 0.3) return 'bg-[#39519B] text-white';
  if (rate >= 0.15) return 'bg-blue-200 text-blue-950';
  if (rate > 0) return 'bg-blue-100 text-blue-900';
  return 'bg-gray-50 text-gray-500 dark:bg-gray-800';
}

function CohortHeatmap({ cohorts }: { cohorts: CohortRow[] }) {
  const { t } = useTranslation('insights');
  const offsets = [1, 2, 3, 4, 5, 6];

  if (cohorts.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-gray-500">
        {t('insights_no_rows', 'Nothing to show for this period.')}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-700">
            <th className="px-3 py-2 text-start text-xs font-semibold uppercase text-gray-500">
              {t('insights_cohort', 'Cohort (first booking)')}
            </th>
            <th className="px-3 py-2 text-end text-xs font-semibold uppercase text-gray-500">
              {t('insights_cohort_size', 'Patients')}
            </th>
            {offsets.map((offset) => (
              <th key={offset} className="px-3 py-2 text-center text-xs font-semibold uppercase text-gray-500">
                {t('insights_month_plus', 'Month +{{n}}', { n: offset })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cohorts.map((cohort) => (
            <tr key={cohort.cohort_month} className="border-b border-gray-100 dark:border-gray-700">
              <td className="px-3 py-2 font-medium">{cohort.cohort_month}</td>
              {cohort.suppressed ? (
                <td colSpan={offsets.length + 1} className="px-3 py-2">
                  <SuppressedValue />
                </td>
              ) : (
                <>
                  <td className="px-3 py-2 text-end">{formatNumber(cohort.size)}</td>
                  {offsets.map((offset) => {
                    const cell = cohort.retention.find((item) => item.month_offset === offset);

                    return (
                      <td key={offset} className="p-1 text-center">
                        {cell ? (
                          <div
                            className={cn('rounded-md px-2 py-1.5 text-xs font-semibold', heat(cell.rate))}
                            title={`n=${cell.n}`}
                          >
                            {formatPercent(cell.rate)}
                          </div>
                        ) : (
                          <span className="text-gray-300">·</span>
                        )}
                      </td>
                    );
                  })}
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ChannelCohortInsights() {
  const { t } = useTranslation('insights');
  const { canView } = useInsightsAccess();
  const [params, setParams] = useState<InsightsPeriodParams>(defaultPeriod);
  const query = useChannelCohortInsights(params, canView);

  return (
    <ReportShell
      query={query}
      canView={canView}
      filters={<InsightsFilterBar value={params} onApply={setParams} />}
    >
      {(data) => {
        const totals = data.totals;
        const money = totals.collected_revenue !== undefined;
        const campaigns = data.by_campaign ?? [];

        return (
          <>
            <PeriodCaption period={data.period} />
            <DefinitionsPanel definitions={data.definitions} />

            <div className={KPI_STAT_GRID_CLASS}>
              <KpiStatCard
                title={t('insights_new_patients', 'New patients')}
                value={totals.suppressed ? <SuppressedValue /> : formatNumber(totals.new_patients)}
                subtitle={t('insights_new_patients_sub', 'First valid booking in the period')}
                icon={PiUserPlusBold}
                color="blue"
              />
              <KpiStatCard
                title={t('insights_bookings_per_patient', 'Bookings / patient')}
                value={
                  totals.suppressed ? '—' : formatNumber(totals.bookings_per_patient ?? null, 2)
                }
                icon={PiRepeatBold}
                color="violet"
              />
              {money ? (
                <>
                  <KpiStatCard
                    title={t('insights_collected_revenue', 'Collected revenue')}
                    value={formatMoney(totals.collected_revenue)}
                    icon={PiCoinsBold}
                    color="emerald"
                  />
                  <KpiStatCard
                    title={t('insights_ltv', 'LTV to date')}
                    value={formatMoney(totals.ltv_to_date)}
                    subtitle={t('insights_ltv_sub', 'Collected revenue per new patient')}
                    icon={PiWalletBold}
                    color="amber"
                  />
                </>
              ) : null}
            </div>

            <Card
              title={t('insights_by_channel', 'By channel')}
              description={t(
                'insights_channel_desc',
                'Patients are attributed to the channel of their first valid booking. Return rates only count mature patients.'
              )}
            >
              <ChannelTable rows={data.by_channel} firstHeader={t('insights_channel', 'Channel')} />
            </Card>

            <Card
              title={t('insights_by_campaign', 'By campaign')}
              description={t(
                'insights_campaign_desc',
                'Based on the campaign key sent with the first booking.'
              )}
            >
              {campaigns.length === 0 ? (
                <Notice tone="gray">
                  {t(
                    'insights_campaign_empty',
                    'No campaign data yet — the website and the mobile app are not sending campaign attribution.'
                  )}
                </Notice>
              ) : (
                <ChannelTable rows={campaigns} firstHeader={t('insights_campaign', 'Campaign')} />
              )}
            </Card>

            <Card
              title={t('insights_cohorts_title', 'Monthly retention')}
              description={t(
                'insights_cohorts_desc',
                'Share of each month’s new patients who book again in month +1…+6. Only elapsed months are shown.'
              )}
            >
              <CohortHeatmap cohorts={data.cohorts} />
            </Card>
          </>
        );
      }}
    </ReportShell>
  );
}
