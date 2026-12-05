'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  PiProhibitBold,
  PiCreditCardBold,
  PiHourglassBold,
  PiNotePencilBold,
} from 'react-icons/pi';
import KpiStatCard, { KPI_STAT_GRID_CLASS } from '@/app/shared/kpis/kpi-stat-card';
import { useFunnelInsights } from '@/framework/insights';
import type {
  BreakdownRow,
  FunnelResponse,
  InsightsPeriodParams,
  PaymentMethodRow,
  PreBooking,
} from '@/types/insights';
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
  useCodeLabel,
  useInsightsAccess,
  type Column,
} from './common';
import { formatMoney, formatNumber } from './format';

function FunnelBars({ steps }: { steps: FunnelResponse['steps'] }) {
  const { t } = useTranslation('insights');
  const label = useCodeLabel();
  const max = Math.max(1, ...steps.map((step) => step.count));

  return (
    <div className="space-y-3">
      {steps.map((step) => (
        <div key={step.step} className="grid grid-cols-1 items-center gap-2 md:grid-cols-[160px_1fr_auto_auto]">
          <span className="text-sm font-medium text-gray-800 dark:text-gray-100">
            {label('funnel_step', step.step)}
          </span>
          <div className="h-7 overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-700">
            <div
              className="flex h-full items-center rounded-lg bg-gradient-to-r from-[#143087] to-[#39519B] px-3 text-xs font-semibold text-white"
              style={{ width: `${Math.max(4, (step.count / max) * 100)}%` }}
            >
              {formatNumber(step.count)}
            </div>
          </div>
          <div className="min-w-[110px] text-xs text-gray-500">
            <div className="mb-0.5">{t('insights_from_previous', 'From previous step')}</div>
            <RateValue rate={step.rate_from_previous} />
          </div>
          <div className="min-w-[110px] text-xs text-gray-500">
            <div className="mb-0.5">{t('insights_from_start', 'From start')}</div>
            <RateValue rate={step.rate_from_start} />
          </div>
        </div>
      ))}
    </div>
  );
}

function BreakdownTable({ rows }: { rows: BreakdownRow[] }) {
  const { t } = useTranslation('insights');

  const columns: Column<BreakdownRow>[] = [
    {
      key: 'label',
      header: t('insights_segment', 'Segment'),
      render: (row) => <span className="font-medium">{row.label}</span>,
    },
    {
      key: 'created',
      header: t('insights_created', 'Created'),
      align: 'right',
      render: (row) => (row.suppressed ? <SuppressedValue /> : formatNumber(row.created)),
    },
    {
      key: 'submitted',
      header: t('insights_submitted', 'Submitted'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : formatNumber(row.submitted)),
    },
    {
      key: 'secured',
      header: t('insights_secured', 'Secured'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : formatNumber(row.secured)),
    },
    {
      key: 'completed',
      header: t('insights_completed', 'Completed'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : formatNumber(row.completed)),
    },
    {
      key: 'secured_rate',
      header: t('insights_secured_rate', 'Secured rate'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : <RateValue rate={row.secured_rate} />),
    },
  ];

  return <DataTable columns={columns} rows={rows} getKey={(row) => row.label} />;
}

function PaymentMethodTable({ rows }: { rows: PaymentMethodRow[] }) {
  const { t } = useTranslation('insights');

  const columns: Column<PaymentMethodRow>[] = [
    {
      key: 'label',
      header: t('insights_payment_method', 'Payment method'),
      render: (row) => <span className="font-medium">{row.label}</span>,
    },
    {
      key: 'submitted',
      header: t('insights_submitted', 'Submitted'),
      align: 'right',
      render: (row) => (row.suppressed ? <SuppressedValue /> : formatNumber(row.submitted)),
    },
    {
      key: 'paid',
      header: t('insights_paid', 'Paid'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : formatNumber(row.paid)),
    },
    {
      key: 'paid_rate',
      header: t('insights_paid_rate', 'Paid rate'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : <RateValue rate={row.paid_rate} />),
    },
  ];

  return <DataTable columns={columns} rows={rows} getKey={(row) => row.label} />;
}

function RecoveryCard({ recovery }: { recovery: FunnelResponse['recovery'] }) {
  const { t } = useTranslation('insights');

  return (
    <Card
      title={t('insights_recovery_title', 'Abandoned booking recovery')}
      description={t(
        'insights_recovery_desc',
        'Bookings that received the abandoned-booking reminder, with and without the automatic coupon.'
      )}
    >
      <Notice tone="amber" className="mb-4">
        {t(
          'insights_recovery_observational',
          'Observational only: there is no holdout group, so this does not prove the coupon caused the payments.'
        )}
      </Notice>

      {recovery.suppressed ? (
        <p className="text-sm text-gray-500">
          <SuppressedValue /> — {recovery.reason}
        </p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div>
              <p className="text-xs uppercase text-gray-500">{t('insights_reminded', 'Reminded')}</p>
              <p className="text-2xl font-bold">{formatNumber(recovery.reminded)}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-gray-500">{t('insights_recovery_rate', 'Recovery rate')}</p>
              <RateValue rate={recovery.recovery_rate} />
            </div>
            <div>
              <p className="text-xs uppercase text-gray-500">{t('insights_with_coupon', 'With coupon')}</p>
              <RateValue rate={recovery.with_coupon} />
            </div>
            <div>
              <p className="text-xs uppercase text-gray-500">{t('insights_without_coupon', 'Without coupon')}</p>
              <RateValue rate={recovery.without_coupon} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Pill tone={recovery.coupon_vs_no_coupon.significant ? 'green' : 'gray'}>
              {recovery.coupon_vs_no_coupon.significant
                ? t('insights_significant', 'Statistically significant')
                : t('insights_not_significant', 'Not significant')}
            </Pill>
            {recovery.coupon_vs_no_coupon.difference !== null ? (
              <span className="text-gray-600 dark:text-gray-300">
                {t('insights_difference', 'Difference')}:{' '}
                {(recovery.coupon_vs_no_coupon.difference * 100).toFixed(1)}{' '}
                {t('insights_pp', 'pp')}
              </span>
            ) : null}
            {recovery.coupon_vs_no_coupon.note ? (
              <span className="text-gray-500">{recovery.coupon_vs_no_coupon.note}</span>
            ) : null}
          </div>

          {recovery.recovered_value !== undefined ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div>
                <p className="text-xs uppercase text-gray-500">{t('insights_recovered_value', 'Recovered value')}</p>
                <p className="text-lg font-bold">{formatMoney(recovery.recovered_value)}</p>
              </div>
              {recovery.coupon_discount_given !== undefined ? (
                <div>
                  <p className="text-xs uppercase text-gray-500">{t('insights_coupon_discount_given', 'Coupon discount given')}</p>
                  <p className="text-lg font-bold">{formatMoney(recovery.coupon_discount_given)}</p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </Card>
  );
}

function PreBookingCard({ preBooking }: { preBooking?: PreBooking }) {
  const { t } = useTranslation('insights');
  const label = useCodeLabel();

  const empty =
    !preBooking ||
    !preBooking.available ||
    preBooking.steps.every((step) => step.visitors === 0);

  return (
    <Card
      title={t('insights_prebooking_title', 'Before booking (visitors)')}
      description={t(
        'insights_prebooking_desc',
        'Visitor-level steps reported by the website and the mobile app. Each step is counted independently.'
      )}
    >
      {empty || !preBooking || !preBooking.available ? (
        <Notice tone="gray">
          {t(
            'insights_prebooking_empty',
            'No data yet — the website and the mobile app are not sending funnel events.'
          )}
        </Notice>
      ) : (
        <div className="space-y-6">
          <DataTable
            rows={preBooking.steps}
            getKey={(row) => row.step}
            columns={[
              {
                key: 'step',
                header: t('insights_step', 'Step'),
                render: (row) => label('prebooking_step', row.step),
              },
              {
                key: 'visitors',
                header: t('insights_visitors', 'Visitors'),
                align: 'right',
                render: (row) => formatNumber(row.visitors),
              },
              {
                key: 'prev',
                header: t('insights_from_previous', 'From previous step'),
                align: 'right',
                render: (row) => <RateValue rate={row.rate_from_previous} />,
              },
              {
                key: 'start',
                header: t('insights_from_start', 'From start'),
                align: 'right',
                render: (row) => <RateValue rate={row.rate_from_start} />,
              },
            ]}
          />

          <div>
            <h4 className="mb-2 text-sm font-semibold">{t('insights_by_campaign', 'By campaign')}</h4>
            <DataTable
              rows={preBooking.by_campaign}
              getKey={(row) => row.campaign_key}
              empty={t('insights_no_campaign_data', 'No campaign data yet.')}
              columns={[
                {
                  key: 'campaign',
                  header: t('insights_campaign', 'Campaign'),
                  render: (row) => <span className="font-medium">{row.campaign_key}</span>,
                },
                {
                  key: 'visitors',
                  header: t('insights_visitors', 'Visitors'),
                  align: 'right',
                  render: (row) => (row.suppressed ? <SuppressedValue /> : formatNumber(row.visitors)),
                },
                {
                  key: 'started',
                  header: t('insights_started_booking', 'Started booking'),
                  align: 'right',
                  render: (row) => (row.suppressed ? '—' : formatNumber(row.started)),
                },
                {
                  key: 'paid',
                  header: t('insights_paid', 'Paid'),
                  align: 'right',
                  render: (row) => (row.suppressed ? '—' : formatNumber(row.paid)),
                },
                {
                  key: 'rate',
                  header: t('insights_start_rate', 'Start rate'),
                  align: 'right',
                  render: (row) => (row.suppressed ? '—' : <RateValue rate={row.start_rate} />),
                },
              ]}
            />
          </div>
          <p className="text-xs text-gray-500">{preBooking.note}</p>
        </div>
      )}
    </Card>
  );
}

export default function FunnelInsights() {
  const { t } = useTranslation('insights');
  const { canView } = useInsightsAccess();
  const [params, setParams] = useState<InsightsPeriodParams>(defaultPeriod);
  const query = useFunnelInsights(params, canView);

  return (
    <ReportShell
      query={query}
      canView={canView}
      filters={<InsightsFilterBar value={params} onApply={setParams} />}
    >
      {(data) => (
        <>
          <PeriodCaption period={data.period} />
          <DefinitionsPanel definitions={data.definitions} />

          <Card
            title={t('insights_funnel_title', 'Reservation funnel')}
            description={t(
              'insights_funnel_desc',
              'Reservations created in the period, by their current state (no step history is stored yet).'
            )}
          >
            <FunnelBars steps={data.steps} />
          </Card>

          <div className={KPI_STAT_GRID_CLASS}>
            <KpiStatCard
              title={t('insights_drop_draft', 'Draft, never submitted')}
              value={formatNumber(data.drop_off.draft_never_submitted)}
              subtitle={
                data.drop_off.unrealised_value
                  ? `${t('insights_unrealised', 'Unrealised')}: ${formatMoney(data.drop_off.unrealised_value.draft)}`
                  : undefined
              }
              icon={PiNotePencilBold}
              color="slate"
            />
            <KpiStatCard
              title={t('insights_drop_pending', 'Stuck in pending payment')}
              value={formatNumber(data.drop_off.stuck_pending_payment)}
              subtitle={
                data.drop_off.unrealised_value
                  ? `${t('insights_unrealised', 'Unrealised')}: ${formatMoney(data.drop_off.unrealised_value.stuck_pending_payment)}`
                  : undefined
              }
              icon={PiHourglassBold}
              color="amber"
            />
            <KpiStatCard
              title={t('insights_drop_failed', 'Payment failed')}
              value={formatNumber(data.drop_off.payment_failed)}
              subtitle={
                data.drop_off.unrealised_value
                  ? `${t('insights_unrealised', 'Unrealised')}: ${formatMoney(data.drop_off.unrealised_value.payment_failed)}`
                  : undefined
              }
              icon={PiCreditCardBold}
              color="red"
            />
            <KpiStatCard
              title={t('insights_drop_canceled', 'Canceled')}
              value={formatNumber(data.drop_off.canceled)}
              icon={PiProhibitBold}
              color="orange"
            />
          </div>

          <RecoveryCard recovery={data.recovery} />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card title={t('insights_by_source', 'By booking source')}>
              <BreakdownTable rows={data.by_reservation_source} />
            </Card>
            <Card title={t('insights_by_payment', 'By payment method')}>
              <PaymentMethodTable rows={data.by_payment_method} />
            </Card>
          </div>

          <Card title={t('insights_by_channel', 'By channel')}>
            <BreakdownTable rows={data.by_channel} />
          </Card>

          <PreBookingCard preBooking={data.pre_booking} />
        </>
      )}
    </ReportShell>
  );
}
