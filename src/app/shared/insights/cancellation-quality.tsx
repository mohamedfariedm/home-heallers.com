'use client';

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  PiCheckCircleBold,
  PiCoinsBold,
  PiProhibitBold,
  PiTrendDownBold,
  PiWarningBold,
} from 'react-icons/pi';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import KpiStatCard, { KPI_STAT_GRID_CLASS } from '@/app/shared/kpis/kpi-stat-card';
import { useCancellationQualityInsights } from '@/framework/insights';
import cn from '@/utils/class-names';
import type {
  CancellationQualityResponse,
  DailyLossDay,
  DriverDimension,
  DriverSegment,
  DoctorScore,
  InsightsPeriodParams,
  RatingBlock,
  ReasonRow,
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
import { formatMoney, formatNumber, formatPercent } from './format';

const GROUP_COLORS: Record<string, string> = {
  supply: '#EF4444',
  price: '#F59E0B',
  payment: '#8B5CF6',
  patient: '#3B82F6',
  data_quality: '#6B7280',
  other: '#9CA3AF',
  unspecified: '#D1D5DB',
};

/* ----------------------------------------------------------------- reasons */

function ReasonsSection({ data, showMoney }: { data: CancellationQualityResponse; showMoney: boolean }) {
  const { t } = useTranslation('insights');
  const label = useCodeLabel();

  const chart = data.by_reason_group
    .filter((row) => !row.suppressed && row.count !== null)
    .map((row) => ({
      name: label('reason_group', row.group),
      group: row.group,
      count: row.count as number,
    }));

  const columns: Column<ReasonRow>[] = [
    {
      key: 'reason',
      header: t('insights_reason', 'Reason'),
      render: (row) => (
        <span className="flex flex-col">
          <span className="font-medium">
            {row.reason === 'unspecified' ? (
              <span className="text-amber-700">
                {t('insights_reason_unspecified_label', 'Reason not recorded')}
              </span>
            ) : (
              label('reason', row.reason)
            )}
          </span>
          <span className="text-[11px] text-gray-500">{label('reason_group', row.group)}</span>
        </span>
      ),
    },
    {
      key: 'count',
      header: t('insights_lost_bookings', 'Lost bookings'),
      align: 'right',
      render: (row) => (row.suppressed ? <SuppressedValue /> : formatNumber(row.count)),
    },
    {
      key: 'share',
      header: t('insights_share_of_lost', 'Share of lost'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : <RateValue rate={row.share_of_lost} />),
    },
    ...(showMoney
      ? ([
          {
            key: 'value',
            header: t('insights_lost_value', 'Lost value'),
            align: 'right',
            render: (row) =>
              row.suppressed || row.lost_value === undefined ? '—' : formatMoney(row.lost_value),
          },
        ] as Column<ReasonRow>[])
      : []),
  ];

  const unspecified = data.by_reason.find((row) => row.reason === 'unspecified' && !row.suppressed);

  return (
    <Card
      title={t('insights_reasons_title', 'Why bookings are lost')}
      description={t(
        'insights_reasons_desc',
        'Canceled and failed bookings by the reason recorded on the reservation.'
      )}
    >
      {unspecified ? (
        <Notice tone="amber" className="mb-4">
          {t(
            'insights_reason_gap',
            'Some lost bookings have no reason recorded. That is a data-capture gap worth fixing.'
          )}
        </Notice>
      ) : null}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,360px)_1fr]">
        <div className="h-[260px]">
          {chart.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">
              {t('insights_no_rows', 'Nothing to show for this period.')}
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} layout="vertical" margin={{ left: 10, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
                <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip formatter={(value: number) => [value.toLocaleString(), t('insights_lost_bookings', 'Lost bookings')]} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {chart.map((item) => (
                    <Cell key={item.group} fill={GROUP_COLORS[item.group] ?? '#6366F1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
        <DataTable columns={columns} rows={data.by_reason} getKey={(row, index) => `${row.reason ?? row.group}-${index}`} />
      </div>
    </Card>
  );
}

/* ----------------------------------------------------------------- drivers */

function SegmentTable({ dimension }: { dimension: DriverDimension }) {
  const { t } = useTranslation('insights');
  const label = useCodeLabel();

  const columns: Column<DriverSegment>[] = [
    {
      key: 'segment',
      header: t('insights_segment', 'Segment'),
      render: (row) => <span className="font-medium">{label(`segment_${dimension.dimension}`, row.segment)}</span>,
    },
    {
      key: 'n',
      header: t('insights_bookings', 'Bookings'),
      align: 'right',
      render: (row) => (row.suppressed ? <SuppressedValue /> : formatNumber(row.n)),
    },
    {
      key: 'lost',
      header: t('insights_lost', 'Lost'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : formatNumber(row.lost)),
    },
    {
      key: 'rate',
      header: t('insights_loss_rate', 'Loss rate'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : <RateValue rate={row.loss_rate} />),
    },
    {
      key: 'lift',
      header: t('insights_lift', 'vs average'),
      align: 'right',
      render: (row) =>
        row.suppressed || row.lift === null ? (
          '—'
        ) : (
          <span
            className={cn(
              'font-semibold',
              row.lift > 1.2 ? 'text-red-600' : row.lift < 0.8 ? 'text-emerald-600' : 'text-gray-600'
            )}
          >
            {row.lift.toFixed(2)}×
          </span>
        ),
    },
    {
      key: 'sig',
      header: t('insights_vs_rest', 'vs the rest'),
      align: 'right',
      render: (row) =>
        row.suppressed || !row.vs_rest ? (
          '—'
        ) : row.vs_rest.significant ? (
          <Pill tone={(row.vs_rest.difference ?? 0) > 0 ? 'red' : 'green'}>
            {(row.vs_rest.difference ?? 0) > 0
              ? t('insights_significantly_higher', 'Significantly higher')
              : t('insights_significantly_lower', 'Significantly lower')}
          </Pill>
        ) : (
          <Pill tone="gray">{t('insights_not_significant', 'Not significant')}</Pill>
        ),
    },
  ];

  return <DataTable columns={columns} rows={dimension.segments} getKey={(row) => row.segment} />;
}

function DriversSection({ drivers }: { drivers: CancellationQualityResponse['drivers'] }) {
  const { t } = useTranslation('insights');
  const label = useCodeLabel();
  const [selected, setSelected] = useState<string | null>(null);

  const dimensions = drivers.suppressed ? [] : drivers.dimensions;
  const ranking = drivers.suppressed ? [] : drivers.ranking;
  const maxEffect = Math.max(0.0001, ...ranking.map((item) => item.effect_size ?? 0));
  const activeName = selected ?? ranking[0]?.dimension ?? null;
  const active = dimensions.find((item) => item.dimension === activeName);

  return (
    <Card
      title={t('insights_drivers_title', 'What separates lost bookings from kept ones')}
      description={t(
        'insights_drivers_desc',
        'Dimensions ranked by how strongly they split lost from kept bookings. Pick one to see its segments.'
      )}
    >
      <Notice tone="amber" className="mb-4">
        {t(
          'insights_association_note',
          'Association, not causation: a high-loss segment may simply have a different mix of services or patients.'
        )}
      </Notice>

      {drivers.suppressed || ranking.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">
          <SuppressedValue />
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,340px)_1fr]">
          <ul className="space-y-2">
            {ranking.map((item) => (
              <li key={item.dimension}>
                <button
                  type="button"
                  onClick={() => setSelected(item.dimension)}
                  className={cn(
                    'w-full rounded-xl border p-3 text-start transition-colors',
                    item.dimension === activeName
                      ? 'border-[#143087] bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">
                      {label('dimension', item.dimension)}
                    </span>
                    <span className="text-xs text-gray-500">
                      {item.effect_size === null ? '—' : item.effect_size.toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
                    <div
                      className="h-full rounded-full bg-[#143087]"
                      style={{ width: `${((item.effect_size ?? 0) / maxEffect) * 100}%` }}
                    />
                  </div>
                  {item.strongest_segment ? (
                    <p className="mt-2 text-xs text-gray-500">
                      {t('insights_strongest', 'Highest loss')}:{' '}
                      <strong>{label(`segment_${item.dimension}`, item.strongest_segment.segment)}</strong>{' '}
                      ({item.strongest_segment.lift.toFixed(2)}×)
                    </p>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>

          <div>
            {active ? (
              <>
                <h4 className="mb-2 text-sm font-semibold">
                  {label('dimension', active.dimension)}
                </h4>
                <SegmentTable dimension={active} />
              </>
            ) : null}
          </div>
        </div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------- daily */

function DailySection({ daily }: { daily: CancellationQualityResponse['daily'] }) {
  const { t } = useTranslation('insights');

  const chart = useMemo(
    () =>
      daily.suppressed
        ? []
        : daily.days.map((day) => ({
            date: day.date.slice(5),
            loss_rate: Number((day.loss_rate * 100).toFixed(1)),
            expected_low: Number((day.expected_low * 100).toFixed(1)),
            expected_high: Number((day.expected_high * 100).toFixed(1)),
            flag: day.flag,
          })),
    [daily]
  );

  return (
    <Card
      title={t('insights_daily_title', 'Daily loss rate')}
      description={t(
        'insights_daily_desc',
        'By day of creation. The dashed lines are the range expected from noise alone (3 standard errors); days outside it are flagged.'
      )}
    >
      {daily.suppressed || chart.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">
          {t('insights_no_rows', 'Nothing to show for this period.')}
        </p>
      ) : (
        <>
          <Notice tone="gray" className="mb-4">
            {t(
              'insights_daily_maturing',
              'Recent days are still maturing: their bookings can still be cancelled, so they look better than they will end up.'
            )}
          </Notice>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chart} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis unit="%" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value: number) => `${value}%`} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="expected_high"
                  name={t('insights_expected_high', 'Expected high')}
                  stroke="#9CA3AF"
                  strokeDasharray="4 4"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="expected_low"
                  name={t('insights_expected_low', 'Expected low')}
                  stroke="#9CA3AF"
                  strokeDasharray="4 4"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="loss_rate"
                  name={t('insights_loss_rate', 'Loss rate')}
                  stroke="#143087"
                  strokeWidth={2}
                  dot={(props: { cx?: number; cy?: number; payload?: { flag: string | null } }) => {
                    const { cx, cy, payload } = props;
                    if (cx === undefined || cy === undefined) return <g />;
                    const flagged = payload?.flag === 'high';

                    return (
                      <circle
                        key={`${cx}-${cy}`}
                        cx={cx}
                        cy={cy}
                        r={flagged ? 6 : 3}
                        fill={flagged ? '#EF4444' : '#143087'}
                        stroke="#fff"
                        strokeWidth={1}
                      />
                    );
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {daily.alerts.length > 0 ? (
            <div className="mt-4">
              <h4 className="mb-2 text-sm font-semibold text-red-700">
                {t('insights_alert_days', 'Unusually high days')}
              </h4>
              <DataTable
                rows={daily.alerts}
                getKey={(row: DailyLossDay) => row.date}
                columns={[
                  { key: 'date', header: t('insights_date', 'Date'), render: (row: DailyLossDay) => row.date },
                  { key: 'n', header: t('insights_bookings', 'Bookings'), align: 'right', render: (row: DailyLossDay) => formatNumber(row.submitted) },
                  { key: 'lost', header: t('insights_lost', 'Lost'), align: 'right', render: (row: DailyLossDay) => formatNumber(row.lost) },
                  { key: 'rate', header: t('insights_loss_rate', 'Loss rate'), align: 'right', render: (row: DailyLossDay) => formatPercent(row.loss_rate) },
                  {
                    key: 'expected',
                    header: t('insights_expected_range', 'Expected range'),
                    align: 'right',
                    render: (row: DailyLossDay) => `${formatPercent(row.expected_low)} – ${formatPercent(row.expected_high)}`,
                  },
                ]}
              />
            </div>
          ) : (
            <p className="mt-4 text-sm text-emerald-700">
              {t('insights_no_alert_days', 'No day was unusually high in this period.')}
            </p>
          )}
        </>
      )}
    </Card>
  );
}

/* ----------------------------------------------------- quality and doctors */

function ratingText(block: RatingBlock | undefined) {
  if (!block || block.suppressed || block.average === null) return <SuppressedValue />;

  return (
    <span>
      <strong>{block.average.toFixed(2)}</strong>
      <span className="ms-1 text-xs text-gray-500">/ 5 · n={formatNumber(block.n)}</span>
    </span>
  );
}

function QualitySection({ quality }: { quality: CancellationQualityResponse['quality'] }) {
  const { t } = useTranslation('insights');

  return (
    <Card title={t('insights_quality_title', 'Service quality')}>
      {quality.suppressed ? (
        <SuppressedValue />
      ) : (
        <div className="grid grid-cols-2 gap-6 md:grid-cols-3 xl:grid-cols-6">
          <div>
            <p className="text-xs uppercase text-gray-500">{t('insights_doctor_rating', 'Doctor rating')}</p>
            {ratingText(quality.doctor_rating)}
          </div>
          <div>
            <p className="text-xs uppercase text-gray-500">{t('insights_reservation_rating', 'Reservation rating')}</p>
            {ratingText(quality.reservation_rating)}
          </div>
          <div>
            <p className="text-xs uppercase text-gray-500">{t('insights_evaluation_rating', 'Evaluation rating')}</p>
            {ratingText(quality.evaluation_rating)}
          </div>
          <div>
            <p className="text-xs uppercase text-gray-500">{t('insights_low_rating_share', 'Low doctor ratings (≤ 2)')}</p>
            <RateValue rate={quality.low_doctor_rating_share} />
          </div>
          <div>
            <p className="text-xs uppercase text-gray-500">{t('insights_rework_rate', 'Rework rate')}</p>
            <RateValue rate={quality.rework_rate} />
          </div>
          <div>
            <p className="text-xs uppercase text-gray-500">{t('insights_attendance', 'Doctor attendance recorded')}</p>
            {quality.attendance.suppressed ? (
              <SuppressedValue />
            ) : (
              <>
                <RateValue rate={quality.attendance.attended_rate} />
                <span className="text-[11px] text-gray-500">
                  {t('insights_completed_sessions', '{{n}} completed sessions', { n: quality.attendance.completed_sessions ?? 0 })}
                </span>
              </>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

function DoctorsSection({ doctors }: { doctors: CancellationQualityResponse['doctors'] }) {
  const { t } = useTranslation('insights');

  const columns: Column<DoctorScore>[] = [
    {
      key: 'doctor',
      header: t('insights_doctor_id', 'Doctor ID'),
      render: (row) => <span className="font-mono font-semibold">#{row.doctor_id}</span>,
    },
    {
      key: 'bookings',
      header: t('insights_bookings', 'Bookings'),
      align: 'right',
      render: (row) => (row.suppressed ? <SuppressedValue /> : formatNumber(row.bookings)),
    },
    {
      key: 'loss',
      header: t('insights_loss_rate', 'Loss rate'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : <RateValue rate={row.loss_rate} />),
    },
    {
      key: 'flag',
      header: t('insights_vs_others', 'vs other doctors'),
      align: 'right',
      render: (row) => {
        if (row.suppressed) return '—';
        if (row.flag === 'worse') return <Pill tone="red">{t('insights_flag_worse', 'Worse')}</Pill>;
        if (row.flag === 'better') return <Pill tone="green">{t('insights_flag_better', 'Better')}</Pill>;

        return <Pill tone="gray">{t('insights_flag_none', 'No clear difference')}</Pill>;
      },
    },
    {
      key: 'rework',
      header: t('insights_rework_rate', 'Rework rate'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : <RateValue rate={row.rework_rate} />),
    },
    {
      key: 'rating',
      header: t('insights_doctor_rating', 'Doctor rating'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : ratingText(row.doctor_rating)),
    },
    {
      key: 'eval',
      header: t('insights_evaluation_rating', 'Evaluation rating'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : ratingText(row.evaluation_rating)),
    },
    {
      key: 'attendance',
      header: t('insights_attendance', 'Doctor attendance recorded'),
      align: 'right',
      render: (row) =>
        row.suppressed || row.attendance.suppressed ? '—' : <RateValue rate={row.attendance.attended_rate} />,
    },
  ];

  return (
    <Card
      title={t('insights_doctors_title', 'Doctor scorecard')}
      description={t(
        'insights_doctors_desc',
        'Only reservations with an assigned doctor. "Worse" means significantly above the other doctors, not that the doctor is at fault. Doctors are shown by ID.'
      )}
    >
      {doctors.suppressed ? (
        <p className="py-6 text-center text-sm text-gray-500">
          <SuppressedValue />
        </p>
      ) : (
        <div className="space-y-6">
          {doctors.weakest.length > 0 ? (
            <div>
              <h4 className="mb-2 text-sm font-semibold text-red-700">
                {t('insights_weakest_doctors', 'Doctors to review first')}
              </h4>
              <ul className="flex flex-wrap gap-3">
                {doctors.weakest.map((doctor) => (
                  <li
                    key={doctor.doctor_id}
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm dark:border-red-900/40 dark:bg-red-900/20"
                  >
                    <span className="font-mono font-semibold">#{doctor.doctor_id}</span>
                    <span className="ms-2 text-gray-700 dark:text-gray-200">
                      {formatPercent(doctor.loss_rate.rate)} · n={doctor.bookings} · +
                      {(doctor.difference_vs_others * 100).toFixed(1)} {t('insights_pp', 'pp')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <DataTable columns={columns} rows={doctors.scorecard} getKey={(row) => row.doctor_id} />
        </div>
      )}
    </Card>
  );
}

/* -------------------------------------------------------------------- page */

export default function CancellationQualityInsights() {
  const { t } = useTranslation('insights');
  const { canView, canSeeRevenue } = useInsightsAccess();
  const [params, setParams] = useState<InsightsPeriodParams>(defaultPeriod);
  const query = useCancellationQualityInsights(params, canView);

  return (
    <ReportShell
      query={query}
      canView={canView}
      filters={<InsightsFilterBar value={params} onApply={setParams} />}
    >
      {(data) => {
        const summary = data.summary;
        const showMoney = !summary.suppressed && summary.lost_value !== undefined;

        return (
          <>
            <PeriodCaption period={data.period} />
            <DefinitionsPanel definitions={data.definitions} />

            {summary.suppressed ? (
              <Notice tone="gray">
                {t('insights_summary_suppressed', 'Not enough bookings in this period to report (fewer than 5).')}
              </Notice>
            ) : (
              <div className={KPI_STAT_GRID_CLASS}>
                <KpiStatCard
                  title={t('insights_submitted_bookings', 'Submitted bookings')}
                  value={formatNumber(summary.submitted)}
                  subtitle={`${t('insights_completed', 'Completed')}: ${formatNumber(summary.completed)}`}
                  icon={PiCheckCircleBold}
                  color="blue"
                />
                <KpiStatCard
                  title={t('insights_lost_rate', 'Lost rate')}
                  value={<RateValue rate={summary.lost_rate} />}
                  subtitle={`${formatNumber(summary.lost)} ${t('insights_lost_bookings', 'Lost bookings').toLowerCase()}`}
                  icon={PiTrendDownBold}
                  color="red"
                />
                <KpiStatCard
                  title={t('insights_canceled', 'Canceled')}
                  value={formatNumber(summary.canceled)}
                  subtitle={`${t('insights_rate', 'Rate')}: ${formatPercent(summary.canceled_rate.rate)}`}
                  icon={PiProhibitBold}
                  color="orange"
                />
                <KpiStatCard
                  title={t('insights_failed', 'Failed')}
                  value={formatNumber(summary.failed)}
                  subtitle={`${t('insights_rate', 'Rate')}: ${formatPercent(summary.failed_rate.rate)}`}
                  icon={PiWarningBold}
                  color="amber"
                />
                {showMoney ? (
                  <KpiStatCard
                    title={t('insights_lost_value', 'Lost value')}
                    value={formatMoney(summary.lost_value)}
                    icon={PiCoinsBold}
                    color="slate"
                  />
                ) : null}
              </div>
            )}

            <ReasonsSection data={data} showMoney={showMoney && canSeeRevenue} />
            <DriversSection drivers={data.drivers} />
            <DailySection daily={data.daily} />
            <QualitySection quality={data.quality} />
            <DoctorsSection doctors={data.doctors} />
          </>
        );
      }}
    </ReportShell>
  );
}
