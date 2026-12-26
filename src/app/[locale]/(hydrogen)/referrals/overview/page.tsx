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
import { ProgramFlow, WaitingForYou } from '@/app/shared/referrals/program-flow';
import { LoadError, Loading, NoAccess, Section, Table, Td, httpStatus } from '@/app/shared/referrals/ui';
import AdminPageShell, { adminSecondaryButtonClass } from '@/components/ui/admin-page-shell';
import { Input } from '@/components/ui/input';
import { routes } from '@/config/routes';
import { usePermissions } from '@/context/PermissionsContext';
import { useReferralOverview } from '@/framework/referrals';
import cn from '@/utils/class-names';

function StatCard({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="text-xs font-medium text-gray-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-gray-900">{value}</div>
      {hint && <div className="mt-1 text-xs text-gray-500">{hint}</div>}
    </div>
  );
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
          <Link
            href={routes.referrals.auditLogs}
            className={cn(adminSecondaryButtonClass, 'ms-auto rounded-md px-4 py-2 text-sm font-medium')}
          >
            {t('audit_title')}
          </Link>
        </div>

        {error ? (
          <LoadError onRetry={() => refetch()} />
        ) : isLoading || !data ? (
          <Loading />
        ) : (
          <>
            <WaitingForYou data={data} access={access} />
            <ProgramFlow data={data} access={access} />

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label={t('stat_claims')} value={formatNumber(data.claims, locale)} hint={t('stat_claims_hint')} />
              <StatCard
                label={t('stat_qualified')}
                value={formatNumber(data.qualified, locale)}
                hint={t('stat_conversion_hint', { percent: conversion })}
              />
              <StatCard
                label={t('stat_reward_cost')}
                value={formatMoney(data.reward_cost, locale, data.currency)}
                hint={t('reward_cost_hint')}
              />
              <StatCard
                label={t('stat_cost_per_qualified')}
                value={formatMoney(data.cost_per_qualified, locale, data.currency)}
                hint={t('stat_not_completed_hint', {
                  expired: formatNumber(data.expired, locale),
                  cancelled: formatNumber(data.cancelled, locale),
                })}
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

            <Section title={t('rewards_by_status')}>
              <Table minWidth={560} head={[t('col_reward_status'), t('col_meaning'), t('col_amount')]}>
                {(['pending', 'approved', 'paid', 'cancelled', 'reversed'] as const).map((key) => (
                  <tr key={key}>
                    <Td className="font-medium text-gray-900">{t(`reward_status_${key}`)}</Td>
                    <Td className="text-gray-500">{t(`reward_meaning_${key}`)}</Td>
                    <Td className="whitespace-nowrap font-semibold">
                      {formatMoney(data.rewards[key], locale, data.currency)}
                    </Td>
                  </tr>
                ))}
              </Table>
            </Section>
          </>
        )}
      </div>
    </AdminPageShell>
  );
}
