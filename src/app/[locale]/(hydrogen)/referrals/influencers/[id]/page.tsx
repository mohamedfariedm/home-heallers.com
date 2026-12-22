'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { PiCopyBold, PiPencilBold, PiPlusBold, PiUserCircleDuotone } from 'react-icons/pi';
import { useModal } from '@/app/shared/modal-views/use-modal';
import AuditLogTable from '@/app/shared/referrals/audit-log-table';
import { formatDate, formatMoney } from '@/app/shared/referrals/format';
import { DealFormModal, InfluencerFormModal } from '@/app/shared/referrals/influencer-forms';
import { resolveReferralPermissions } from '@/app/shared/referrals/permissions';
import {
  BudgetBar,
  Empty,
  InfoRow,
  LoadError,
  Loading,
  NoAccess,
  Section,
  StatusBadge,
  httpStatus,
  selectCls,
} from '@/app/shared/referrals/ui';
import AdminPageShell from '@/components/ui/admin-page-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { routes } from '@/config/routes';
import { usePermissions } from '@/context/PermissionsContext';
import { useInfluencer } from '@/framework/referrals';

export default function InfluencerDetailsPage() {
  const params = useParams();
  const id = params?.id as string;
  const { t, i18n } = useTranslation('referrals');
  const { permissions } = usePermissions();
  const access = resolveReferralPermissions(permissions);
  const { openModal } = useModal();
  const [historyFor, setHistoryFor] = useState('influencer');
  const { data: influencer, isLoading, error, refetch } = useInfluencer(
    access.viewInfluencers ? id : undefined
  );

  if (!access.viewInfluencers || httpStatus(error) === 403) return <NoAccess />;
  if (isLoading) return <Loading />;
  if (error || !influencer) {
    return <LoadError notFound={httpStatus(error) === 404} onRetry={() => refetch()} />;
  }

  const deals = influencer.deals ?? [];
  const locale = i18n.language;

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text).then(() => toast.success(t('copied')));
  };

  return (
    <AdminPageShell
      title={influencer.name}
      description={t('influencer_details')}
      icon={<PiUserCircleDuotone />}
      breadcrumb={[
        { href: '/', name: t('home') },
        { href: routes.referrals.influencers, name: t('influencers_title') },
        { name: influencer.name },
      ]}
      actions={
        access.influencers ? (
          <Button
            variant="outline"
            className="flex items-center gap-2"
            onClick={() =>
              openModal({ view: <InfluencerFormModal influencer={influencer} />, customSize: '560px' })
            }
          >
            <PiPencilBold className="h-4 w-4" />
            {t('edit')}
          </Button>
        ) : null
      }
    >
      <div className="space-y-5">
        <Section title={t('influencer_info')}>
          <InfoRow label={t('field_name')}>{influencer.name}</InfoRow>
          <InfoRow label={t('field_mobile')}>
            <span dir="ltr">{influencer.mobile}</span>
          </InfoRow>
          <InfoRow label={t('field_status')}>
            <StatusBadge kind="influencer" value={influencer.status} />
          </InfoRow>
          <InfoRow label={t('col_app_account')}>
            {influencer.app_account_linked ? (
              <span className="text-green-700">{t('linked')}</span>
            ) : (
              <span className="text-amber-700">{t('app_account_hint')}</span>
            )}
          </InfoRow>
          <InfoRow label={t('field_note')}>
            <span dir="auto">{influencer.note || '—'}</span>
          </InfoRow>
          <InfoRow label={t('col_created')}>
            {formatDate(influencer.created_at, locale)}
            {influencer.created_by ? ` · ${t('by_user', { id: influencer.created_by })}` : ''}
          </InfoRow>
        </Section>

        <Section
          title={t('deals')}
          actions={
            access.influencers ? (
              <Button
                size="sm"
                className="flex items-center gap-2"
                onClick={() =>
                  openModal({ view: <DealFormModal influencerId={influencer.id} />, customSize: '640px' })
                }
              >
                <PiPlusBold className="h-4 w-4" />
                {t('deal_new')}
              </Button>
            ) : null
          }
        >
          {deals.length === 0 ? (
            <Empty message={t('deals_empty')} />
          ) : (
            <div className="space-y-3">
              {deals.map((deal) => (
                <div key={deal.id} className="rounded-lg border border-gray-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-lg font-semibold text-gray-900">{deal.code}</span>
                        <Badge variant="flat" color={deal.is_running ? 'success' : 'secondary'}>
                          {deal.is_running ? t('deal_running') : deal.is_active ? t('deal_out_of_dates') : t('deal_off')}
                        </Badge>
                      </div>
                      {deal.share_url && (
                        <button
                          type="button"
                          onClick={() => copy(deal.share_url!)}
                          className="flex items-center gap-1 text-xs text-[#143087] hover:underline"
                          dir="ltr"
                        >
                          <PiCopyBold className="h-3.5 w-3.5" />
                          {deal.share_url}
                        </button>
                      )}
                    </div>
                    {access.influencers && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          openModal({
                            view: <DealFormModal influencerId={influencer.id} deal={deal} />,
                            customSize: '640px',
                          })
                        }
                      >
                        {t('edit')}
                      </Button>
                    )}
                  </div>
                  <div className="mt-3 grid gap-2 text-sm text-gray-700 sm:grid-cols-4">
                    <div>
                      <span className="text-gray-500">{t('field_fixed_amount')}: </span>
                      {formatMoney(deal.fixed_amount, locale)}
                    </div>
                    <div>
                      <span className="text-gray-500">{t('field_starts_at')}: </span>
                      {formatDate(deal.starts_at, locale, false)}
                    </div>
                    <div>
                      <span className="text-gray-500">{t('field_ends_at')}: </span>
                      {deal.ends_at ? formatDate(deal.ends_at, locale, false) : t('no_end')}
                    </div>
                    <div>
                      <span className="text-gray-500">{t('deal_created_by')}: </span>
                      {deal.created_by ? t('by_user', { id: deal.created_by }) : '—'}
                    </div>
                  </div>
                  <div className="mt-3">
                    <BudgetBar
                      cap={deal.budget_cap}
                      spent={deal.budget_spent}
                      reserved={deal.budget_reserved}
                      locale={locale}
                    />
                  </div>
                  <div className="mt-3 flex gap-4 text-xs">
                    <Link
                      href={`${routes.referrals.index}?deal_id=${deal.id}`}
                      className="text-[#143087] hover:underline"
                    >
                      {t('deal_referrals')}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-gray-500">{t('deal_creator_hint')}</p>
        </Section>

        {access.view && (
          <Section
            title={t('tab_history')}
            actions={
              <select className={selectCls} value={historyFor} onChange={(e) => setHistoryFor(e.target.value)}>
                <option value="influencer">{t('entity_influencer')}</option>
                {deals.map((deal) => (
                  <option key={deal.id} value={`deal:${deal.id}`}>
                    {t('entity_influencer_deal')}: {deal.code}
                  </option>
                ))}
              </select>
            }
          >
            <AuditLogTable
              showEntity={false}
              filters={
                historyFor.startsWith('deal:')
                  ? { entity_type: 'influencer_deal', entity_id: historyFor.split(':')[1] }
                  : { entity_type: 'influencer', entity_id: String(influencer.id) }
              }
            />
          </Section>
        )}
      </div>
    </AdminPageShell>
  );
}
