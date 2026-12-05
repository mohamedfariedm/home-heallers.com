'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PiCoinsBold, PiPercentBold, PiTicketBold, PiUsersBold } from 'react-icons/pi';
import KpiStatCard, { KPI_STAT_GRID_CLASS } from '@/app/shared/kpis/kpi-stat-card';
import { useCouponRoiInsights } from '@/framework/insights';
import type { CouponSummary, InsightsPeriodParams } from '@/types/insights';
import {
  Card,
  DataTable,
  DefinitionsPanel,
  InsightsFilterBar,
  Notice,
  PeriodCaption,
  Pill,
  RateValue,
  ReportShell,
  SuppressedValue,
  defaultPeriod,
  useInsightsAccess,
  type Column,
} from './common';
import { formatMoney, formatNumber, formatPercent, humanize } from './format';

/** Above this share of paid bookings from existing patients, flag possible cannibalisation. */
const CANNIBALISATION_WARNING = 0.5;

function summaryColumns(t: (key: string, fallback: string) => string): Column<CouponSummary>[] {
  return [
    {
      key: 'redemptions',
      header: t('insights_redemptions', 'Redemptions'),
      align: 'right',
      render: (row) => (row.suppressed ? <SuppressedValue /> : formatNumber(row.redemptions)),
    },
    {
      key: 'paid_rate',
      header: t('insights_paid_rate', 'Paid rate'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : <RateValue rate={row.paid_rate} />),
    },
    {
      key: 'discount_given',
      header: t('insights_discount_given', 'Discount given'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : formatMoney(row.discount_given)),
    },
    {
      key: 'discount_unrealised',
      header: t('insights_discount_unrealised', 'Discount on unpaid'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : formatMoney(row.discount_unrealised)),
    },
    {
      key: 'collected',
      header: t('insights_collected_revenue', 'Collected revenue'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : formatMoney(row.collected_revenue)),
    },
    {
      key: 'rpd',
      header: t('insights_revenue_per_discount', 'Revenue per discount'),
      align: 'right',
      render: (row) =>
        row.suppressed || row.revenue_per_discount == null
          ? '—'
          : `${formatNumber(row.revenue_per_discount, 2)}×`,
    },
    {
      key: 'new_share',
      header: t('insights_new_patient_share', 'New patients'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : <RateValue rate={row.new_patient_share} />),
    },
    {
      key: 'existing_share',
      header: t('insights_existing_patient_share', 'Existing patients'),
      align: 'right',
      render: (row) => {
        if (row.suppressed || row.existing_patient_share == null) return '—';

        return (
          <span className="inline-flex flex-col items-end gap-1">
            <span className="font-semibold">{formatPercent(row.existing_patient_share)}</span>
            {row.existing_patient_share > CANNIBALISATION_WARNING ? (
              <Pill tone="amber">
                {t('insights_cannibalisation', 'Possible cannibalisation')}
              </Pill>
            ) : null}
          </span>
        );
      },
    },
    {
      key: 'repeat',
      header: t('insights_repeat_90d', 'Repeat in 90 d'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : <RateValue rate={row.repeat_90d} />),
    },
  ];
}

export default function CouponRoiInsights() {
  const { t } = useTranslation('insights');
  const { canView, canSeeRevenue } = useInsightsAccess();
  const allowed = canView && canSeeRevenue;
  const [params, setParams] = useState<InsightsPeriodParams>(defaultPeriod);
  const query = useCouponRoiInsights(params, allowed);

  return (
    <ReportShell
      query={query}
      canView={allowed}
      noPermissionText={t(
        'insights_coupons_no_permission',
        'Coupon ROI contains revenue data and needs the revenue permission as well.'
      )}
      filters={<InsightsFilterBar value={params} onApply={setParams} showChannelFilters={false} />}
    >
      {(data) => {
        const totals = data.totals;

        return (
          <>
            <PeriodCaption period={data.period} />
            <DefinitionsPanel definitions={data.definitions} />

            <Notice tone="amber">
              {t(
                'insights_coupons_limits',
                'There is no counterfactual or margin data: this shows revenue returned per unit of discount, not proof that a coupon caused a booking.'
              )}
            </Notice>

            <div className={KPI_STAT_GRID_CLASS}>
              <KpiStatCard
                title={t('insights_redemptions', 'Redemptions')}
                value={totals.suppressed ? <SuppressedValue /> : formatNumber(totals.redemptions)}
                subtitle={
                  totals.suppressed
                    ? undefined
                    : `${t('insights_paid_bookings', 'Paid bookings')}: ${formatNumber(totals.paid_bookings ?? null)}`
                }
                icon={PiTicketBold}
                color="purple"
              />
              <KpiStatCard
                title={t('insights_discount_given', 'Discount given')}
                value={totals.suppressed ? '—' : formatMoney(totals.discount_given)}
                subtitle={
                  totals.suppressed
                    ? undefined
                    : `${t('insights_discount_unrealised', 'Discount on unpaid')}: ${formatMoney(totals.discount_unrealised)}`
                }
                icon={PiPercentBold}
                color="amber"
              />
              <KpiStatCard
                title={t('insights_collected_revenue', 'Collected revenue')}
                value={totals.suppressed ? '—' : formatMoney(totals.collected_revenue)}
                icon={PiCoinsBold}
                color="emerald"
              />
              <KpiStatCard
                title={t('insights_revenue_per_discount', 'Revenue per discount')}
                value={
                  totals.suppressed || totals.revenue_per_discount == null
                    ? '—'
                    : `${formatNumber(totals.revenue_per_discount, 2)}×`
                }
                subtitle={t('insights_revenue_per_discount_sub', '1× means each unit of discount returned one unit of revenue')}
                icon={PiUsersBold}
                color="blue"
              />
            </div>

            <Card title={t('insights_by_coupon_source', 'By coupon source')}>
              <DataTable
                rows={data.by_source}
                getKey={(row) => row.source}
                columns={[
                  {
                    key: 'source',
                    header: t('insights_source', 'Source'),
                    render: (row) => <span className="font-medium">{humanize(row.source)}</span>,
                  },
                  ...(summaryColumns(t) as Column<CouponSummary & { source: string }>[]),
                ]}
              />
            </Card>

            <Card
              title={t('insights_by_coupon', 'By coupon')}
              description={t('insights_by_coupon_desc', 'Top coupons by redemptions. Coupons with fewer than 5 redemptions show "Not enough data".')}
            >
              <DataTable
                rows={data.by_coupon}
                getKey={(row, index) => row.coupon_id ?? `${row.code}-${index}`}
                columns={[
                  {
                    key: 'code',
                    header: t('insights_coupon', 'Coupon'),
                    render: (row) =>
                      row.suppressed && !row.code ? (
                        <SuppressedValue />
                      ) : (
                        <span className="flex flex-col">
                          <span className="font-mono font-semibold">{row.code ?? '—'}</span>
                          {row.source ? (
                            <span className="text-[11px] text-gray-500">{humanize(row.source)}</span>
                          ) : null}
                        </span>
                      ),
                  },
                  ...(summaryColumns(t) as Column<
                    CouponSummary & { coupon_id: string | null; code: string | null; source: string | null }
                  >[]),
                ]}
              />
            </Card>
          </>
        );
      }}
    </ReportShell>
  );
}
