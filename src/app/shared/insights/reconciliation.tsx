'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  PiCheckCircleBold,
  PiCoinsBold,
  PiReceiptBold,
  PiWalletBold,
} from 'react-icons/pi';
import KpiStatCard, { KPI_STAT_GRID_CLASS } from '@/app/shared/kpis/kpi-stat-card';
import { useReconciliationInsights } from '@/framework/insights';
import type {
  ExceptionSeverity,
  InsightsPeriodParams,
  ReconciliationException,
  ReconciliationResponse,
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
  defaultPeriod,
  useCodeLabel,
  useInsightsAccess,
  type Column,
} from './common';
import { formatMoney, formatNumber, humanize } from './format';
import { actualPaymentMethodLabel } from '@/utils/actual-payment-method';

const SEVERITY_ORDER: Record<ExceptionSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  info: 3,
};

const SEVERITY_TONE = {
  critical: 'red',
  high: 'amber',
  medium: 'blue',
  info: 'gray',
} as const;

function StatusCounts({ counts }: { counts: Record<string, number> }) {
  const label = useCodeLabel();
  const entries = Object.entries(counts);

  if (entries.length === 0) return <span className="text-gray-400">—</span>;

  return (
    <div className="flex flex-wrap gap-2">
      {entries.map(([status, count]) => (
        <Pill key={status} tone={status === 'paid' ? 'green' : status === 'failed' ? 'red' : 'gray'}>
          {label('attempt_status', status)}: {formatNumber(count)}
        </Pill>
      ))}
    </div>
  );
}

function ProviderCard({
  name,
  provider,
}: {
  name: string;
  provider: ReconciliationResponse['providers']['telr'] | ReconciliationResponse['providers']['tamara'];
}) {
  const { t } = useTranslation('insights');

  return (
    <Card title={name}>
      {!provider.available ? (
        <p className="text-sm text-gray-500">
          {t('insights_provider_unavailable', 'Not available (no data for this provider).')}
        </p>
      ) : (
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-1 text-xs uppercase text-gray-500">{t('insights_attempts', 'Attempts by status')}</p>
            <StatusCounts counts={provider.attempts_by_status} />
          </div>
          {'attempts_by_flow' in provider ? (
            <div>
              <p className="mb-1 text-xs uppercase text-gray-500">{t('insights_attempts_flow', 'Attempts by flow')}</p>
              <StatusCounts counts={provider.attempts_by_flow} />
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs uppercase text-gray-500">{t('insights_success_rate', 'Success rate')}</p>
              <RateValue rate={provider.success_rate} />
            </div>
            <div>
              <p className="text-xs uppercase text-gray-500">{t('insights_needs_review', 'Needs review')}</p>
              <p className="text-lg font-bold">{formatNumber(provider.needs_review)}</p>
            </div>
            {'refund_records' in provider ? (
              <div>
                <p className="text-xs uppercase text-gray-500">{t('insights_refund_records', 'Refund records')}</p>
                <p className="text-lg font-bold">{formatNumber(provider.refund_records)}</p>
              </div>
            ) : null}
            {'wallet_topups' in provider ? (
              <div>
                <p className="text-xs uppercase text-gray-500">{t('insights_wallet_topups', 'Wallet top-ups')}</p>
                <p className="text-lg font-bold">{formatNumber(provider.wallet_topups)}</p>
              </div>
            ) : null}
          </div>
          {'refund_tracking' in provider ? (
            <Notice tone="gray">
              {t('insights_refund_not_tracked', 'Refunds are not stored for this provider, so refund reconciliation is not available.')}
            </Notice>
          ) : null}
        </div>
      )}
    </Card>
  );
}

function ExceptionRow({ item }: { item: ReconciliationException }) {
  const { t } = useTranslation('insights');
  const label = useCodeLabel();

  return (
    <li className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={SEVERITY_TONE[item.severity]}>{label('severity', item.severity)}</Pill>
        <span className="font-semibold text-gray-900 dark:text-white">
          {label('exception', item.code)}
        </span>
        <span className="ms-auto text-lg font-bold">{formatNumber(item.count)}</span>
        {item.amount !== undefined ? (
          <span className="text-sm text-gray-600 dark:text-gray-300">
            {t('insights_amount', 'Amount')}: {formatMoney(item.amount)}
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{item.description}</p>

      {item.sample_reservation_ids?.length ? (
        <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500">
          {t('insights_sample_reservations', 'Sample reservations')}:
          {item.sample_reservation_ids.map((id) => (
            <span
              key={id}
              className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[#143087] dark:bg-blue-900/20 dark:text-blue-300"
            >
              #{id}
            </span>
          ))}
        </p>
      ) : null}

      {item.sample_attempt_ids?.length ? (
        <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500">
          {t('insights_sample_attempts', 'Sample gateway attempts')}:
          {item.sample_attempt_ids.map((id) => (
            <span key={id} className="rounded bg-gray-100 px-2 py-0.5 font-mono dark:bg-gray-700">
              #{id}
            </span>
          ))}
        </p>
      ) : null}
    </li>
  );
}

export default function ReconciliationInsights() {
  const { t, i18n } = useTranslation('insights');
  const { canView } = useInsightsAccess();
  const [params, setParams] = useState<InsightsPeriodParams>(defaultPeriod);
  const query = useReconciliationInsights(params, canView);

  return (
    <ReportShell
      query={query}
      canView={canView}
      filters={<InsightsFilterBar value={params} onApply={setParams} showChannelFilters={false} />}
    >
      {(data) => {
        const summary = data.summary;
        const money = summary.billed !== undefined;
        const open = data.exceptions
          .filter((item) => item.count > 0)
          .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
        const clean = data.exceptions.filter((item) => item.count === 0);

        const methodColumns: Column<ReconciliationResponse['by_method'][number]>[] = [
          {
            key: 'method',
            header: t('insights_payment_method', 'Payment method'),
            render: (row) => <span className="font-medium">{humanize(row.method)}</span>,
          },
          {
            key: 'submitted',
            header: t('insights_submitted', 'Submitted'),
            align: 'right',
            render: (row) => formatNumber(row.submitted),
          },
          {
            key: 'paid',
            header: t('insights_paid', 'Paid'),
            align: 'right',
            render: (row) => formatNumber(row.paid),
          },
          {
            key: 'rate',
            header: t('insights_paid_rate', 'Paid rate'),
            align: 'right',
            render: (row) => <RateValue rate={row.paid_rate} />,
          },
          ...(money
            ? ([
                {
                  key: 'collected',
                  header: t('insights_collected', 'Collected'),
                  align: 'right',
                  render: (row) =>
                    row.collected === undefined ? '—' : formatMoney(row.collected),
                },
              ] as Column<ReconciliationResponse['by_method'][number]>[])
            : []),
        ];

        type ActualMethodRow = NonNullable<ReconciliationResponse['by_actual_method']>[number];
        const actualMethodColumns: Column<ActualMethodRow>[] = [
          {
            key: 'method',
            header: t('insights_payment_method', 'Payment method'),
            render: (row) => (
              <span className="font-medium">
                {actualPaymentMethodLabel(row.method, i18n.language?.startsWith('ar') ? 'ar' : 'en')}
              </span>
            ),
          },
          {
            key: 'paid',
            header: t('insights_paid', 'Paid'),
            align: 'right',
            render: (row) => formatNumber(row.paid),
          },
          ...(money
            ? ([
                {
                  key: 'collected',
                  header: t('insights_collected', 'Collected'),
                  align: 'right',
                  render: (row) => formatMoney(row.collected),
                },
              ] as Column<ActualMethodRow>[])
            : []),
        ];

        return (
          <>
            <PeriodCaption period={data.period} />
            <DefinitionsPanel definitions={data.definitions} />

            <div className={KPI_STAT_GRID_CLASS}>
              <KpiStatCard
                title={t('insights_reservations_created', 'Reservations created')}
                value={formatNumber(summary.reservations_created)}
                subtitle={`${t('insights_valid', 'Valid')}: ${formatNumber(summary.valid_reservations)}`}
                icon={PiReceiptBold}
                color="blue"
              />
              <KpiStatCard
                title={t('insights_paid_reservations', 'Paid')}
                value={formatNumber(summary.paid_reservations)}
                subtitle={`${t('insights_cash_pending', 'Cash pending')}: ${formatNumber(summary.cash_pending_reservations)}`}
                icon={PiCheckCircleBold}
                color="emerald"
              />
              <KpiStatCard
                title={t('insights_collection_rate', 'Collection rate')}
                value={<RateValue rate={summary.collection_rate} />}
                icon={PiWalletBold}
                color="violet"
              />
              {money ? (
                <KpiStatCard
                  title={t('insights_collected', 'Collected')}
                  value={formatMoney(summary.collected)}
                  subtitle={`${t('insights_billed', 'Billed')}: ${formatMoney(summary.billed)} · ${t('insights_outstanding', 'Outstanding')}: ${formatMoney(summary.outstanding)}`}
                  icon={PiCoinsBold}
                  color="amber"
                />
              ) : null}
            </div>

            {money ? (
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {t('insights_payment_discount_given', 'Payment discount given')}:{' '}
                <strong>{formatMoney(summary.payment_discount_given)}</strong>
                {' · '}
                {t('insights_provider_fee_collected', 'Provider fee collected')}:{' '}
                <strong>{formatMoney(summary.provider_fee_collected)}</strong>
              </p>
            ) : null}

            <Card
              title={t('insights_exceptions_title', 'Exceptions')}
              description={t(
                'insights_exceptions_desc',
                'Rule violations between reservations, gateway attempts and invoices. Sorted by severity; sample ids help you open the records.'
              )}
            >
              {open.length === 0 ? (
                <Notice tone="blue">
                  {t('insights_no_exceptions', 'No exceptions found for this period.')}
                </Notice>
              ) : (
                <ul className="space-y-3">
                  {open.map((item) => (
                    <ExceptionRow key={item.code} item={item} />
                  ))}
                </ul>
              )}
              {clean.length > 0 && open.length > 0 ? (
                <details className="mt-4 text-sm text-gray-500">
                  <summary className="cursor-pointer">
                    {t('insights_checks_clean', 'Checks with no issues: {{n}}', { n: clean.length })}
                  </summary>
                  <ul className="mt-2 list-disc ps-5">
                    {clean.map((item) => (
                      <li key={item.code}>{item.description}</li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </Card>

            <Card title={t('insights_by_method', 'By payment method')}>
              <DataTable columns={methodColumns} rows={data.by_method} getKey={(row) => row.method} />
            </Card>

            {data.by_actual_method ? (
              <Card
                title={t('insights_by_actual_method', 'By payment method used')}
                description={t(
                  'insights_by_actual_method_desc',
                  'Paid reservations by the method the gateway reported. "Not reported" means the gateway gave no method.'
                )}
              >
                <DataTable
                  columns={actualMethodColumns}
                  rows={data.by_actual_method}
                  getKey={(row) => row.method}
                />
              </Card>
            ) : null}

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <ProviderCard name="Telr" provider={data.providers.telr} />
              <ProviderCard name="Tamara" provider={data.providers.tamara} />
            </div>
          </>
        );
      }}
    </ReportShell>
  );
}
