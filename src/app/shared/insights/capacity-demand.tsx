'use client';

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { localeRangeArrow } from '@/utils/locale-range-arrow';
import { DatePicker } from '@/components/ui/datepicker';
import {
  DATE_DISPLAY_FORMAT,
  formatIsoDate,
  parseIsoDate,
} from '@/app/shared/doctor-targets/dates';
import { useCapacityDemandInsights } from '@/framework/insights';
import cn from '@/utils/class-names';
import type {
  CapacityCategoryRow,
  CapacityCity,
  CapacityDemandParams,
  RiskLevel,
} from '@/types/insights';
import {
  Card,
  DataTable,
  DefinitionsPanel,
  Notice,
  Pill,
  ReportShell,
  SuppressedValue,
  useCodeLabel,
  useInsightsAccess,
  type Column,
} from './common';
import { formatNumber, formatPercent, toIsoDate } from './format';

const RISK_TONE = { high: 'red', medium: 'amber', low: 'green', unknown: 'gray' } as const;
const RISK_ORDER: Record<RiskLevel, number> = { high: 0, medium: 1, low: 2, unknown: 3 };

const FIELD_LABEL = 'text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400';
const FIELD_INPUT =
  'h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-[#143087] focus:ring-2 focus:ring-[#143087]/20 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100';

/* ---------------------------------------------------------------- controls */

function CapacityControls({
  value,
  onApply,
}: {
  value: CapacityDemandParams;
  onApply: (next: CapacityDemandParams) => void;
}) {
  const { t } = useTranslation('insights');
  const [asOf, setAsOf] = useState<Date | null>(() => parseIsoDate(value.as_of));
  const [weeks, setWeeks] = useState(String(value.weeks ?? 8));
  const [horizon, setHorizon] = useState(String(value.horizon ?? 4));
  const [cityId, setCityId] = useState(value.city_id ? String(value.city_id) : '');

  const apply = () =>
    onApply({
      as_of: formatIsoDate(asOf) || undefined,
      weeks: Number(weeks),
      horizon: Number(horizon),
      city_id: cityId && Number(cityId) > 0 ? Number(cityId) : undefined,
    });

  const reset = () => {
    setAsOf(new Date());
    setWeeks('8');
    setHorizon('4');
    setCityId('');
    onApply({ as_of: toIsoDate(new Date()), weeks: 8, horizon: 4 });
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label className={FIELD_LABEL}>{t('insights_as_of', 'As of')}</label>
          <DatePicker
            selected={asOf}
            onChange={(date: Date | null) => setAsOf(date)}
            dateFormat={DATE_DISPLAY_FORMAT}
            placeholderText="dd/mm/yyyy"
            inputProps={{ className: 'w-full', inputClassName: 'border-gray-200 dark:border-gray-700 rounded-lg' }}
          />
        </div>
        <div className="space-y-1.5">
          <label className={FIELD_LABEL}>{t('insights_history_weeks', 'History (weeks)')}</label>
          <select className={FIELD_INPUT} value={weeks} onChange={(event) => setWeeks(event.target.value)}>
            {[4, 6, 8, 12, 16, 26].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className={FIELD_LABEL}>{t('insights_horizon_weeks', 'Forecast (weeks)')}</label>
          <select className={FIELD_INPUT} value={horizon} onChange={(event) => setHorizon(event.target.value)}>
            {[1, 2, 3, 4, 6, 8].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className={FIELD_LABEL}>{t('insights_city_id', 'City ID (optional)')}</label>
          <input
            className={FIELD_INPUT}
            inputMode="numeric"
            value={cityId}
            onChange={(event) => setCityId(event.target.value.replace(/\D/g, ''))}
            placeholder={t('insights_all_cities', 'All cities')}
          />
        </div>
      </div>
      <div className="mt-4 flex gap-3">
        <Button size="sm" onClick={apply} disabled={!asOf} className="bg-[#143087] text-white hover:bg-[#0F2466]">
          {t('insights_apply', 'Apply')}
        </Button>
        <Button size="sm" variant="outline" onClick={reset}>
          {t('insights_reset', 'Reset')}
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- chart */

function CityChart({ city }: { city: Extract<CapacityCity, { suppressed: false }> }) {
  const { t } = useTranslation('insights');

  const data = useMemo(() => {
    const history = Object.entries(city.demand.history_weekly).map(([week, sessions]) => ({
      week: week.slice(5),
      demand: sessions,
    }));
    const forecast = city.forecast.map((row) => ({
      week: row.week_start.slice(5),
      forecast: row.mean,
      band: [row.low80, row.high80] as [number, number],
    }));

    // Connect the history line to the first forecast point.
    const last = history[history.length - 1];
    if (last && forecast[0]) forecast.unshift({ week: last.week, forecast: last.demand, band: [last.demand, last.demand] });

    return [...history.slice(0, -1), ...mergeByWeek(history, forecast)];
  }, [city]);

  const capacity = city.supply.capacity_proxy_sessions_per_week;

  return (
    <div className="h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
          <XAxis dataKey="week" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip />
          <Legend />
          <Area
            dataKey="band"
            name={t('insights_forecast_range', 'Forecast range (80%)')}
            stroke="none"
            fill="#93C5FD"
            fillOpacity={0.45}
            isAnimationActive={false}
          />
          <Line
            dataKey="demand"
            name={t('insights_demand_sessions', 'Demand (sessions / week)')}
            stroke="#143087"
            strokeWidth={2}
            dot={{ r: 3 }}
            connectNulls
          />
          <Line
            dataKey="forecast"
            name={t('insights_forecast', 'Forecast')}
            stroke="#2563EB"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={{ r: 3 }}
            connectNulls
          />
          {capacity !== null ? (
            <ReferenceLine
              y={capacity}
              stroke="#EF4444"
              strokeDasharray="6 4"
              label={{
                value: t('insights_capacity_line', 'Estimated capacity'),
                position: 'insideTopRight',
                fill: '#EF4444',
                fontSize: 11,
              }}
            />
          ) : null}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

type Point = { week: string; demand?: number; forecast?: number; band?: [number, number] };

/** Merge history and forecast points that share a week label (the join point). */
function mergeByWeek(history: Array<{ week: string; demand: number }>, forecast: Point[]): Point[] {
  const byWeek = new Map<string, Point>();
  const lastHistory = history[history.length - 1];

  if (lastHistory) byWeek.set(lastHistory.week, { week: lastHistory.week, demand: lastHistory.demand });

  forecast.forEach((point) => {
    byWeek.set(point.week, { ...(byWeek.get(point.week) ?? {}), ...point });
  });

  return Array.from(byWeek.values());
}

/* ------------------------------------------------------------------ cities */

function CitiesSection({ cities }: { cities: CapacityCity[] }) {
  const { t } = useTranslation('insights');
  const label = useCodeLabel();

  const sorted = useMemo(
    () => [...cities].sort((a, b) => RISK_ORDER[a.risk] - RISK_ORDER[b.risk]),
    [cities]
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = sorted.find((city) => city.city_id === (selectedId ?? sorted.find((c) => !c.suppressed)?.city_id));

  const columns: Column<CapacityCity>[] = [
    {
      key: 'city',
      header: t('insights_city', 'City'),
      render: (row) => (
        <button
          type="button"
          onClick={() => setSelectedId(row.city_id)}
          className="font-mono font-semibold text-[#143087] hover:underline"
        >
          #{row.city_id}
        </button>
      ),
    },
    {
      key: 'risk',
      header: t('insights_risk', 'Risk'),
      render: (row) => <Pill tone={RISK_TONE[row.risk]}>{label('risk', row.risk)}</Pill>,
    },
    {
      key: 'demand',
      header: t('insights_weekly_demand', 'Demand / week'),
      align: 'right',
      render: (row) =>
        row.suppressed ? (
          <SuppressedValue />
        ) : (
          <span className="flex flex-col items-end">
            <span className="font-semibold">{formatNumber(row.demand.recent_weekly_mean, 1)}</span>
            <span className="text-[11px] text-gray-500">
              {t('insights_recent_4w', 'last 4 weeks')}
            </span>
          </span>
        ),
    },
    {
      key: 'capacity',
      header: t('insights_capacity_estimate', 'Estimated capacity / week'),
      align: 'right',
      render: (row) => formatNumber(row.supply.capacity_proxy_sessions_per_week, 1),
    },
    {
      key: 'ratio',
      header: t('insights_demand_to_capacity', 'Demand ÷ capacity'),
      align: 'right',
      render: (row) =>
        row.suppressed || row.demand_to_capacity === null ? (
          '—'
        ) : (
          <span className={cn('font-semibold', row.demand_to_capacity > 1 ? 'text-red-600' : 'text-gray-700')}>
            {row.demand_to_capacity.toFixed(2)}
          </span>
        ),
    },
    {
      key: 'doctors',
      header: t('insights_doctors', 'Doctors (working / registered)'),
      align: 'right',
      render: (row) => `${row.supply.working_doctors} / ${row.supply.registered_active_doctors}`,
    },
    {
      key: 'unmet',
      header: t('insights_unmet_share', 'Unmet demand'),
      align: 'right',
      render: (row) => (row.suppressed ? '—' : formatPercent(row.demand.unmet_share)),
    },
    {
      key: 'next',
      header: t('insights_next_week_shortfall', 'Shortfall chance (next week)'),
      align: 'right',
      render: (row) =>
        row.suppressed || row.forecast.length === 0 || row.forecast[0].p_shortfall === null
          ? '—'
          : formatPercent(row.forecast[0].p_shortfall, 0),
    },
    {
      key: 'backlog',
      header: t('insights_assignment_backlog', 'Unassigned, next 7 days'),
      align: 'right',
      render: (row) => (
        <span className={cn(row.assignment_backlog > 0 && 'font-semibold text-amber-700')}>
          {formatNumber(row.assignment_backlog)}
        </span>
      ),
    },
  ];

  return (
    <>
      <Card
        title={t('insights_cities_title', 'Cities')}
        description={t(
          'insights_cities_desc',
          'Sorted by risk. Click a city ID to see its demand history and forecast.'
        )}
      >
        <DataTable columns={columns} rows={sorted} getKey={(row) => row.city_id} />
      </Card>

      {selected && !selected.suppressed ? (
        <Card
          title={`${t('insights_city', 'City')} #${selected.city_id}`}
          description={t(
            'insights_city_chart_desc',
            'Weekly sessions demanded (served + unmet), the 4-week forecast with its 80% range, and the estimated capacity line.'
          )}
        >
          {selected.forecast.length === 0 ? (
            <Notice tone="gray" className="mb-4">
              {t('insights_no_forecast', 'Not enough history to forecast (at least 4 weeks are needed).')}
            </Notice>
          ) : null}
          <CityChart city={selected} />

          {selected.forecast.length > 0 ? (
            <div className="mt-4">
              <DataTable
                rows={selected.forecast}
                getKey={(row) => row.week_start}
                columns={[
                  { key: 'week', header: t('insights_week_start', 'Week starting'), render: (row) => row.week_start },
                  { key: 'mean', header: t('insights_forecast', 'Forecast'), align: 'right', render: (row) => formatNumber(row.mean, 1) },
                  {
                    key: 'range',
                    header: t('insights_forecast_range', 'Forecast range (80%)'),
                    align: 'right',
                    render: (row) => `${formatNumber(row.low80, 1)} – ${formatNumber(row.high80, 1)}`,
                  },
                  { key: 'booked', header: t('insights_booked_so_far', 'Already booked'), align: 'right', render: (row) => formatNumber(row.booked_so_far) },
                  { key: 'gap', header: t('insights_expected_gap', 'Expected gap'), align: 'right', render: (row) => (row.expected_gap === null ? '—' : formatNumber(row.expected_gap, 1)) },
                  { key: 'p', header: t('insights_shortfall_chance', 'Shortfall chance'), align: 'right', render: (row) => (row.p_shortfall === null ? '—' : formatPercent(row.p_shortfall, 0)) },
                ]}
              />
            </div>
          ) : null}

          <p className="mt-4 text-xs text-gray-500">
            {t('insights_doctor_throughput', 'A busy doctor here delivers about {{p80}} sessions a week (average {{avg}}).', {
              p80: formatNumber(selected.supply.p80_sessions_per_working_doctor_week, 1),
              avg: formatNumber(selected.supply.avg_sessions_per_working_doctor_week, 1),
            })}
          </p>
        </Card>
      ) : null}
    </>
  );
}

/* -------------------------------------------------------------- categories */

function CategoriesSection({ categories }: { categories: CapacityCategoryRow[] }) {
  const { t } = useTranslation('insights');

  const columns: Column<CapacityCategoryRow>[] = [
    { key: 'city', header: t('insights_city', 'City'), render: (row) => <span className="font-mono">#{row.city_id}</span> },
    { key: 'category', header: t('insights_category', 'Category'), render: (row) => <span className="font-mono">#{row.category_id}</span> },
    { key: 'sessions', header: t('insights_sessions_history', 'Sessions (history)'), align: 'right', render: (row) => formatNumber(row.total_sessions) },
    { key: 'recent', header: t('insights_weekly_demand', 'Demand / week'), align: 'right', render: (row) => formatNumber(row.recent_weekly_mean, 1) },
    {
      key: 'eligible',
      header: t('insights_eligible_doctors', 'Eligible doctors'),
      align: 'right',
      render: (row) =>
        row.no_eligible_doctors ? (
          <Pill tone="red">{t('insights_no_eligible', 'None — nobody can serve it')}</Pill>
        ) : (
          formatNumber(row.eligible_doctors)
        ),
    },
    {
      key: 'load',
      header: t('insights_sessions_per_doctor', 'Sessions / eligible doctor'),
      align: 'right',
      render: (row) => (row.recent_sessions_per_eligible_doctor === null ? '—' : formatNumber(row.recent_sessions_per_eligible_doctor, 1)),
    },
    {
      key: 'next',
      header: t('insights_next_week_forecast', 'Next week forecast'),
      align: 'right',
      render: (row) =>
        row.next_week_forecast
          ? `${formatNumber(row.next_week_forecast.mean, 1)} (${formatNumber(row.next_week_forecast.low80, 1)}–${formatNumber(row.next_week_forecast.high80, 1)})`
          : '—',
    },
  ];

  return (
    <Card
      title={t('insights_categories_title', 'City × category')}
      description={t(
        'insights_categories_desc',
        'Top 30 cells by demand. Cells with fewer than 5 sessions are omitted. Eligible doctors are active doctors in the city whose categories include it.'
      )}
    >
      <DataTable
        columns={columns}
        rows={categories}
        getKey={(row) => `${row.city_id}-${row.category_id}`}
        rowClassName={(row) => (row.no_eligible_doctors ? 'bg-red-50/60 dark:bg-red-900/10' : undefined)}
      />
    </Card>
  );
}

/* -------------------------------------------------------------------- page */

export default function CapacityDemandInsights() {
  const { t } = useTranslation('insights');
  const { canView } = useInsightsAccess();
  const [params, setParams] = useState<CapacityDemandParams>({
    as_of: toIsoDate(new Date()),
    weeks: 8,
    horizon: 4,
  });
  const query = useCapacityDemandInsights(params, canView);

  return (
    <ReportShell
      query={query}
      canView={canView}
      filters={<CapacityControls value={params} onApply={setParams} />}
    >
      {(data) => (
        <>
          <Notice tone="amber">
            {t(
              'insights_capacity_proxy_note',
              'Estimated capacity is not a count of free slots (no doctor availability data exists). It is the number of doctors who recently delivered sessions × what a busy doctor typically delivers per week.'
            )}
          </Notice>
          <DefinitionsPanel definitions={data.definitions} />
          <p className="text-xs text-gray-500">
            {t('insights_history_caption', 'History')}: {data.history.week_starts[0]} {localeRangeArrow()}{' '}
            {data.history.week_starts[data.history.week_starts.length - 1]} · {data.history.note}
          </p>

          {data.cities.length === 0 ? (
            <Notice tone="gray">{t('insights_no_rows', 'Nothing to show for this period.')}</Notice>
          ) : (
            <CitiesSection cities={data.cities} />
          )}
          <CategoriesSection categories={data.categories} />
        </>
      )}
    </ReportShell>
  );
}
