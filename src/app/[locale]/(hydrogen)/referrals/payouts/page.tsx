'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { PiPlusBold, PiReceiptDuotone, PiXBold } from 'react-icons/pi';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { buildQuery, formatDate, formatMoney, previousPeriod } from '@/app/shared/referrals/format';
import { resolveReferralPermissions } from '@/app/shared/referrals/permissions';
import {
  Empty,
  FieldError,
  LoadError,
  Loading,
  NoAccess,
  Pager,
  StatusBadge,
  Table,
  Td,
  httpStatus,
  selectCls,
} from '@/app/shared/referrals/ui';
import AdminPageShell, { adminPrimaryButtonClass } from '@/components/ui/admin-page-shell';
import { ActionIcon } from '@/components/ui/action-icon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text, Title } from '@/components/ui/text';
import { routes } from '@/config/routes';
import { usePermissions } from '@/context/PermissionsContext';
import { serverFieldErrors, useGeneratePayouts, usePayouts } from '@/framework/referrals';
import cn from '@/utils/class-names';

const PAGE_SIZE = 20;

function GenerateDialog() {
  const { t } = useTranslation('referrals');
  const { closeModal } = useModal();
  const generate = useGeneratePayouts();
  const [period, setPeriod] = useState(previousPeriod());
  const [error, setError] = useState('');

  return (
    <form
      className="flex flex-col gap-4 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        generate.mutate(period, {
          onSuccess: () => closeModal(),
          onError: (err) => setError(serverFieldErrors(err).period || ''),
        });
      }}
    >
      <div className="flex items-center justify-between">
        <Title as="h4" className="font-semibold">
          {t('generate_title')}
        </Title>
        <ActionIcon size="sm" variant="text" onClick={closeModal}>
          <PiXBold className="h-auto w-5" />
        </ActionIcon>
      </div>
      <Text className="text-sm text-gray-600">{t('generate_explain')}</Text>
      <div>
        <Input type="month" label={t('field_period')} value={period} onChange={(e) => setPeriod(e.target.value)} />
        <FieldError message={error} />
      </div>
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={closeModal}>
          {t('cancel')}
        </Button>
        <Button type="submit" disabled={!period} isLoading={generate.isPending}>
          {t('generate')}
        </Button>
      </div>
    </form>
  );
}

export default function PayoutsPage() {
  const { t, i18n } = useTranslation('referrals');
  const locale = i18n.language;
  const { permissions } = usePermissions();
  const access = resolveReferralPermissions(permissions);
  const { openModal } = useModal();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [period, setPeriod] = useState('');

  const query = buildQuery({ status, period, page, per_page: PAGE_SIZE });
  const { data, isLoading, error, refetch } = usePayouts(query, access.payouts);

  if (!access.payouts || httpStatus(error) === 403) return <NoAccess />;

  const rows = data?.data ?? [];

  return (
    <AdminPageShell
      title={t('payouts_title')}
      description={t('payouts_description')}
      icon={<PiReceiptDuotone />}
      breadcrumb={[{ href: '/', name: t('home') }, { name: t('menu_group') }, { name: t('payouts_title') }]}
      actions={
        <Button
          className={cn(adminPrimaryButtonClass, 'flex items-center gap-2')}
          onClick={() => openModal({ view: <GenerateDialog />, customSize: '480px' })}
        >
          <PiPlusBold className="h-4 w-4" />
          <span>{t('generate')}</span>
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <select
            className={selectCls}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t('all_statuses')}</option>
            {['draft', 'approved', 'paid'].map((s) => (
              <option key={s} value={s}>
                {t(`payout_status_${s}`)}
              </option>
            ))}
          </select>
          <div className="w-44">
            <Input
              type="month"
              value={period}
              onChange={(e) => {
                setPeriod(e.target.value);
                setPage(1);
              }}
            />
          </div>
          {(status || period) && (
            <Button
              variant="text"
              size="sm"
              onClick={() => {
                setStatus('');
                setPeriod('');
                setPage(1);
              }}
            >
              {t('reset_filters')}
            </Button>
          )}
        </div>
        <p className="text-xs text-gray-500">{t('payouts_hint')}</p>

        {error ? (
          <LoadError onRetry={() => refetch()} />
        ) : isLoading ? (
          <Loading />
        ) : rows.length === 0 ? (
          <Empty message={status || period ? t('no_match') : t('payouts_empty')} />
        ) : (
          <Table
            head={[
              t('col_id'),
              t('col_influencer'),
              t('field_period'),
              t('col_lines'),
              t('col_total'),
              t('col_status'),
              t('col_created'),
              t('col_paid'),
            ]}
          >
            {rows.map((row) => (
              <tr key={row.id}>
                <Td>
                  <Link href={routes.referrals.payout(row.id)} className="font-semibold text-[#143087] hover:underline">
                    #{row.id}
                  </Link>
                </Td>
                <Td>
                  <Link href={routes.referrals.influencer(row.influencer.id)} className="hover:underline">
                    {row.influencer.name || `#${row.influencer.id}`}
                  </Link>
                </Td>
                <Td className="font-mono">{row.period}</Td>
                <Td>{row.lines_count}</Td>
                <Td className="font-semibold">{formatMoney(row.total, locale, row.currency)}</Td>
                <Td>
                  <StatusBadge kind="payout" value={row.status} />
                </Td>
                <Td className="whitespace-nowrap text-xs">
                  {formatDate(row.created_at, locale)}
                  <div className="text-gray-500">{row.created_by?.name || t('actor_monthly_job')}</div>
                </Td>
                <Td className="text-xs">
                  {row.paid_at ? (
                    <>
                      <div>{formatDate(row.paid_at, locale)}</div>
                      <div className="font-mono text-gray-500">{row.transfer_reference}</div>
                    </>
                  ) : (
                    '—'
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        )}
        <Pager total={data?.total ?? 0} pageSize={PAGE_SIZE} page={page} onChange={setPage} />
      </div>
    </AdminPageShell>
  );
}
