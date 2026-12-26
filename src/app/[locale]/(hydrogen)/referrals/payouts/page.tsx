'use client';

import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { PiPlusBold, PiReceiptDuotone, PiXBold } from 'react-icons/pi';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { buildQuery, previousPeriod } from '@/app/shared/referrals/format';
import { PayoutSteps } from '@/app/shared/referrals/payout-steps';
import PayoutsTable from '@/app/shared/referrals/payouts-table';
import { resolveReferralPermissions } from '@/app/shared/referrals/permissions';
import {
  Empty,
  FieldError,
  LoadError,
  Loading,
  NoAccess,
  Pager,
  httpStatus,
  selectCls,
} from '@/app/shared/referrals/ui';
import AdminPageShell, { adminPrimaryButtonClass } from '@/components/ui/admin-page-shell';
import { ActionIcon } from '@/components/ui/action-icon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text, Title } from '@/components/ui/text';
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
  const { t } = useTranslation('referrals');
  const searchParams = useSearchParams();
  const { permissions } = usePermissions();
  const access = resolveReferralPermissions(permissions);
  const { openModal } = useModal();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState(searchParams.get('status') || '');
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
        <PayoutSteps />
        <p className="text-xs text-gray-500">{t('payouts_hint')}</p>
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

        {error ? (
          <LoadError onRetry={() => refetch()} />
        ) : isLoading ? (
          <Loading />
        ) : rows.length === 0 ? (
          <Empty message={status || period ? t('no_match') : t('payouts_empty')} />
        ) : (
          <PayoutsTable rows={rows} />
        )}
        <Pager total={data?.total ?? 0} pageSize={PAGE_SIZE} page={page} onChange={setPage} />
      </div>
    </AdminPageShell>
  );
}
