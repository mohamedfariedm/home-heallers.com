'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { PiChartLineUpDuotone } from 'react-icons/pi';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { buildQuery, formatMoney, formatNumber, toDateInput } from '@/app/shared/referrals/format';
import { resolveReferralPermissions } from '@/app/shared/referrals/permissions';
import { LoadError, Loading, NoAccess, Section, Table, Td, httpStatus } from '@/app/shared/referrals/ui';
import AdminPageShell from '@/components/ui/admin-page-shell';
import { Input } from '@/components/ui/input';
import { routes } from '@/config/routes';
import { usePermissions } from '@/context/PermissionsContext';
import { useReferralOverview } from '@/framework/referrals';

function StatCard({
  label,
  value,
  href,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  href?: string;
  hint?: string;
}) {
  const body = (
    <div className="h-full rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition hover:border-[#143087]/40">
      <div className="text-xs font-medium text-gray-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-gray-900">{value}</div>
      {hint && <div className="mt-1 text-xs text-gray-500">{hint}</div>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default function ReferralOverviewPage() {
  const { t, i18n } = useTranslation('referrals');
  const locale = i18n.language;
  const { permissions } = usePermissions();
  const access = resolveReferralPermissions(permissions);
  const [from, setFrom] = useState(() => toDateInput(new Date(Date.now() - 29 * 86400000)));
  const [to, setTo] = useState(() => toDateInput(new Date()));

  const { data, isLoading, error, refetch } = useReferralOverview(buildQuery({ from, to }), access.view);

  if (!access.view || httpStatus(error) === 403) return <NoAccess />;

  const conversion = data && data.claims > 0 ? `${((data.qualified / data.claims) * 100).toFixed(1)}%` : '—';

  return (
    <AdminPageShell
      title={t('overview_title')}
      description={t('overview_description')}
      icon={<PiChartLineUpDuotone />}
      breadcrumb={[{ href: '/', name: t('home') }, { name: t('menu_group') }, { name: t('overview_title') }]}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-44">
            <Input type="date" label={t('from')} value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="w-44">
            <Input type="date" label={t('to')} value={to} min={from} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>

        {error ? (
          <LoadError onRetry={() => refetch()} />
        ) : isLoading || !data ? (
          <Loading />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label={t('stat_claims')} value={formatNumber(data.claims, locale)} />
              <StatCard label={t('stat_qualified')} value={formatNumber(data.qualified, locale)} />
              <StatCard label={t('stat_conversion')} value={conversion} />
              <StatCard
                label={t('stat_reward_cost')}
                value={formatMoney(data.reward_cost, locale, data.currency)}
                hint={t('reward_cost_hint')}
              />
              <StatCard
                label={t('stat_cost_per_qualified')}
                value={formatMoney(data.cost_per_qualified, locale, data.currency)}
              />
              <StatCard
                label={t('stat_expired_cancelled')}
                value={`${formatNumber(data.expired, locale)} / ${formatNumber(data.cancelled, locale)}`}
              />
              <StatCard label={t('stat_open_flags')} value={formatNumber(data.open_flags, locale)} href={routes.referrals.flags} />
              <StatCard
                label={t('stat_draft_payouts')}
                value={formatNumber(data.draft_payouts, locale)}
                href={access.payouts ? routes.referrals.payouts : undefined}
              />
            </div>

            <Section title={t('daily_chart')}>
              <div className="h-72 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.daily} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d: string) => d.slice(5)} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={32} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="claims" name={t('stat_claims')} stroke="#143087" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="qualified" name={t('stat_qualified')} stroke="#16a34a" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Section>

            <div className="grid gap-5 lg:grid-cols-2">
              <Section title={t('by_program')}>
                <Table minWidth={420} head={[t('col_program'), t('stat_claims'), t('stat_qualified'), t('col_reward')]}>
                  {data.by_program.map((row) => (
                    <tr key={row.program_key}>
                      <Td>{t(`program_${row.program_key}`, { defaultValue: row.program_key })}</Td>
                      <Td>{formatNumber(row.claims, locale)}</Td>
                      <Td>{formatNumber(row.qualified, locale)}</Td>
                      <Td>{formatMoney(row.reward_amount, locale, data.currency)}</Td>
                    </tr>
                  ))}
                </Table>
              </Section>
              <Section title={t('rewards_by_status')}>
                <Table minWidth={320} head={[t('col_reward_status'), t('col_amount')]}>
                  {(['pending', 'approved', 'paid', 'cancelled', 'reversed'] as const).map((key) => (
                    <tr key={key}>
                      <Td>{t(`reward_status_${key}`)}</Td>
                      <Td>{formatMoney(data.rewards[key], locale, data.currency)}</Td>
                    </tr>
                  ))}
                </Table>
              </Section>
            </div>
          </>
        )}
      </div>
    </AdminPageShell>
  );
}
