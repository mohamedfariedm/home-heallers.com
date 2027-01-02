'use client';

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PiShieldWarningDuotone } from 'react-icons/pi';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { buildQuery, formatDate, localized } from '@/app/shared/referrals/format';
import { resolveReferralPermissions } from '@/app/shared/referrals/permissions';
import ReviewFlagDialog, { flagDetails } from '@/app/shared/referrals/review-dialog';
import {
  Empty,
  LoadError,
  Loading,
  NoAccess,
  Pager,
  ReferralLink,
  StatusBadge,
  Table,
  Td,
  httpStatus,
  selectCls,
} from '@/app/shared/referrals/ui';
import AdminPageShell from '@/components/ui/admin-page-shell';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/context/PermissionsContext';
import { useRiskFlags } from '@/framework/referrals';

const PAGE_SIZE = 20;

export default function RiskFlagsPage() {
  const { t, i18n } = useTranslation('referrals');
  const locale = i18n.language;
  const { permissions } = usePermissions();
  const access = resolveReferralPermissions(permissions);
  const { openModal } = useModal();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('open');
  const [reason, setReason] = useState('');

  const query = buildQuery({ status, reason, page, per_page: PAGE_SIZE });
  const { data, isLoading, error, refetch } = useRiskFlags(query, access.viewFlags);

  if (!access.viewFlags || httpStatus(error) === 403) return <NoAccess />;

  const rows = data?.data ?? [];

  return (
    <AdminPageShell
      title={t('flags_title')}
      description={t('flags_description')}
      icon={<PiShieldWarningDuotone />}
      breadcrumb={[{ href: '/', name: t('home') }, { name: t('menu_group') }, { name: t('flags_title') }]}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            className={selectCls}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            {['open', 'approved', 'rejected'].map((s) => (
              <option key={s} value={s}>
                {t(`flag_status_${s}`)}
              </option>
            ))}
          </select>
          <select
            className={selectCls}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t('all_reasons')}</option>
            <option value="claim_spike">{t('flag_reason_claim_spike')}</option>
            <option value="same_device">{t('flag_reason_same_device')}</option>
          </select>
        </div>
        <p className="text-xs text-gray-500">{t('flags_hint')}</p>

        {error ? (
          <LoadError onRetry={() => refetch()} />
        ) : isLoading ? (
          <Loading />
        ) : rows.length === 0 ? (
          <Empty message={status === 'open' ? t('flags_empty_open') : t('no_match')} />
        ) : (
          <Table
            head={[
              t('col_id'),
              t('referral'),
              t('col_reason'),
              t('col_details'),
              t('col_status'),
              t('col_created'),
              t('col_reviewed'),
              ...(access.review && status === 'open' ? [t('col_actions')] : []),
            ]}
          >
            {rows.map((flag) => (
              <tr key={flag.id}>
                <Td>#{flag.id}</Td>
                <Td>
                  <ReferralLink id={flag.referral_id} />
                </Td>
                <Td>{localized(flag.reason_label, locale) || flag.reason}</Td>
                <Td className="text-xs">{flagDetails(flag, t) || '—'}</Td>
                <Td>
                  <StatusBadge kind="flag" value={flag.status} />
                </Td>
                <Td className="whitespace-nowrap text-xs">{formatDate(flag.created_at, locale)}</Td>
                <Td className="text-xs">
                  {flag.reviewed_at ? (
                    <>
                      <div>{formatDate(flag.reviewed_at, locale)}</div>
                      {flag.note && (
                        <div className="text-gray-500" dir="auto">
                          {flag.note}
                        </div>
                      )}
                    </>
                  ) : (
                    '—'
                  )}
                </Td>
                {access.review && status === 'open' && (
                  <Td>
                    {flag.status === 'open' && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() =>
                            openModal({ view: <ReviewFlagDialog flag={flag} decision="approve" />, customSize: '520px' })
                          }
                        >
                          {t('approve')}
                        </Button>
                        <Button
                          size="sm"
                          color="danger"
                          variant="outline"
                          onClick={() =>
                            openModal({ view: <ReviewFlagDialog flag={flag} decision="reject" />, customSize: '520px' })
                          }
                        >
                          {t('reject')}
                        </Button>
                      </div>
                    )}
                  </Td>
                )}
              </tr>
            ))}
          </Table>
        )}
        <Pager total={data?.total ?? 0} pageSize={PAGE_SIZE} page={page} onChange={setPage} />
      </div>
    </AdminPageShell>
  );
}
