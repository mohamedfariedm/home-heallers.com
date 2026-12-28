'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { PiPlusBold, PiUserCircleDuotone } from 'react-icons/pi';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { commissionShort } from '@/app/shared/referrals/commission';
import { buildQuery, formatDate, formatNumber } from '@/app/shared/referrals/format';
import { InfluencerFormModal } from '@/app/shared/referrals/influencer-forms';
import { resolveReferralPermissions } from '@/app/shared/referrals/permissions';
import {
  Empty,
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { routes } from '@/config/routes';
import { usePermissions } from '@/context/PermissionsContext';
import { useInfluencers } from '@/framework/referrals';
import cn from '@/utils/class-names';

const PAGE_SIZE = 20;

export default function InfluencersPage() {
  const { t, i18n } = useTranslation('referrals');
  const { permissions } = usePermissions();
  const access = resolveReferralPermissions(permissions);
  const { openModal } = useModal();
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const query = buildQuery({ page, per_page: PAGE_SIZE, search, status });
  const { data, isLoading, error, refetch } = useInfluencers(query, access.viewInfluencers);

  if (!access.viewInfluencers || httpStatus(error) === 403) return <NoAccess />;

  const rows = data?.data ?? [];

  return (
    <AdminPageShell
      title={t('influencers_title')}
      description={t('influencers_description')}
      icon={<PiUserCircleDuotone />}
      breadcrumb={[{ href: '/', name: t('home') }, { name: t('menu_group') }, { name: t('influencers_title') }]}
      actions={
        access.influencers ? (
          <Button
            className={cn(adminPrimaryButtonClass, 'flex items-center gap-2')}
            onClick={() => openModal({ view: <InfluencerFormModal />, customSize: '640px' })}
          >
            <PiPlusBold className="h-4 w-4" />
            <span>{t('influencer_new')}</span>
          </Button>
        ) : null
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-full sm:w-72">
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('influencers_search')}
            />
          </div>
          <select
            className={selectCls}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t('all_statuses')}</option>
            <option value="active">{t('influencer_status_active')}</option>
            <option value="inactive">{t('influencer_status_inactive')}</option>
          </select>
        </div>

        {error ? (
          <LoadError onRetry={() => refetch()} />
        ) : isLoading ? (
          <Loading />
        ) : rows.length === 0 ? (
          <Empty message={search || status ? t('no_match') : t('influencers_empty')} />
        ) : (
          <Table
            minWidth={820}
            head={[t('col_name'), t('col_mobile'), t('col_code'), t('col_earns'), t('col_status'), t('col_app_account'), t('col_created')]}
          >
            {rows.map((row) => (
              <tr key={row.id}>
                <Td className="font-semibold text-gray-900">
                  <Link href={routes.referrals.influencer(row.id)} className="hover:text-[#143087] hover:underline">
                    {row.name}
                  </Link>
                </Td>
                <Td>
                  <span dir="ltr">{row.mobile}</span>
                </Td>
                <Td>
                  {row.deals_count === 0 ? (
                    <Link href={routes.referrals.influencer(row.id)} className="text-amber-700 underline">
                      {t('no_code_yet')}
                    </Link>
                  ) : (
                    <>
                      <span className="font-mono">{row.deals?.[0]?.code ?? row.deals_count ?? '—'}</span>
                      {(row.deals?.length ?? 0) > 1 && (
                        <span className="ms-1 text-xs text-gray-500">+{formatNumber(row.deals!.length - 1, i18n.language)}</span>
                      )}
                    </>
                  )}
                </Td>
                <Td>{row.deals?.[0] ? commissionShort(row.deals[0], i18n.language) : '—'}</Td>
                <Td>
                  <StatusBadge kind="influencer" value={row.status} />
                </Td>
                <Td>
                  {row.app_account_linked ? (
                    <span className="text-green-700">{t('linked')}</span>
                  ) : (
                    <span className="text-amber-700">{t('not_linked')}</span>
                  )}
                </Td>
                <Td>{formatDate(row.created_at, i18n.language, false)}</Td>
              </tr>
            ))}
          </Table>
        )}
        <Pager total={data?.total ?? 0} pageSize={PAGE_SIZE} page={page} onChange={setPage} />
      </div>
    </AdminPageShell>
  );
}
