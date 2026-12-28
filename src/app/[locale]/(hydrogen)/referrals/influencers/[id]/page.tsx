'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { PiCopyBold, PiPencilBold, PiPlusBold, PiUserCircleDuotone } from 'react-icons/pi';
import { useModal } from '@/app/shared/modal-views/use-modal';
import AuditLogTable from '@/app/shared/referrals/audit-log-table';
import { CommissionSentence, commissionValues } from '@/app/shared/referrals/commission';
import { formatDate, formatMoney } from '@/app/shared/referrals/format';
import { DealFormModal, InfluencerFormModal } from '@/app/shared/referrals/influencer-forms';
import StaffLink from '@/app/shared/staff-link';
import PayoutsTable from '@/app/shared/referrals/payouts-table';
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
import AdminPageShell, { adminPrimaryButtonClass } from '@/components/ui/admin-page-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { routes } from '@/config/routes';
import { usePermissions } from '@/context/PermissionsContext';
import { useInfluencer, usePayouts } from '@/framework/referrals';
import cn from '@/utils/class-names';

function MoneyCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="text-xs font-medium text-gray-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-gray-900">{value}</div>
      <div className="mt-1 text-xs leading-5 text-gray-500">{hint}</div>
    </div>
  );
}

export default function InfluencerDetailsPage() {
  const params = useParams();
  const id = params?.id as string;
  const { t, i18n } = useTranslation('referrals');
  const { permissions } = usePermissions();
  const access = resolveReferralPermissions(permissions);
  const { openModal } = useModal();
  const [historyChoice, setHistoryFor] = useState<string | null>(null);
  const { data: influencer, isLoading, error, refetch } = useInfluencer(
    access.viewInfluencers ? id : undefined
  );
  const statements = usePayouts(`influencer_id=${id}&per_page=100`, access.payouts && Boolean(id));

  if (!access.viewInfluencers || httpStatus(error) === 403) return <NoAccess />;
  if (isLoading) return <Loading />;
  if (error || !influencer) {
    return <LoadError notFound={httpStatus(error) === 404} onRetry={() => refetch()} />;
  }

  const deals = influencer.deals ?? [];
  const locale = i18n.language;
  // Commission changes are recorded on the code, so an influencer with one code opens on it.
  const historyFor = historyChoice ?? (deals.length === 1 ? `deal:${deals[0].id}` : 'influencer');
  const paid = deals.reduce((sum, deal) => sum + deal.budget_spent, 0);
  const reserved = deals.reduce((sum, deal) => sum + deal.budget_reserved, 0);
  // One code without a limit means the influencer has no limit overall.
  const limit = deals.some((deal) => deal.budget_cap === null)
    ? null
    : deals.reduce((sum, deal) => sum + (deal.budget_cap ?? 0), 0);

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
              openModal({ view: <InfluencerFormModal influencer={influencer} />, customSize: '640px' })
            }
          >
            <PiPencilBold className="h-4 w-4" />
            {t('edit')}
          </Button>
        ) : null
      }
    >
      <div className="space-y-5">
        {deals.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-3">
            <MoneyCard label={t('money_limit')} value={limit === null ? t('no_limit') : formatMoney(limit, locale)} hint={t('money_limit_hint')} />
            <MoneyCard label={t('budget_spent')} value={formatMoney(paid, locale)} hint={t('money_paid_hint')} />
            <MoneyCard label={t('budget_reserved')} value={formatMoney(reserved, locale)} hint={t('money_reserved_hint')} />
          </div>
        )}

        <Section
          title={t('deals')}
          actions={
            access.influencers ? (
              <Button
                size="sm"
                className={cn(adminPrimaryButtonClass, 'flex items-center gap-2')}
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
            <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50 px-6 py-8 text-center">
              <p className="text-sm font-medium text-gray-900">{t('deals_empty')}</p>
              <p className="mt-1 text-sm text-gray-600">{t('deals_empty_hint')}</p>
            </div>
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
                  <p className="mt-3 text-sm leading-6 text-gray-800">
                    <CommissionSentence values={commissionValues(deal)} />
                  </p>
                  <div className="mt-3 grid gap-2 text-sm text-gray-700 sm:grid-cols-3">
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
                      <StaffLink user={deal.created_by_user} inline />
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

        {access.payouts && (
          <Section title={t('influencer_payouts')}>
            <p className="-mt-2 mb-4 text-sm text-gray-500">{t('influencer_payouts_hint')}</p>
            {statements.error ? (
              <LoadError onRetry={() => statements.refetch()} />
            ) : statements.isLoading ? (
              <Loading />
            ) : (statements.data?.data.length ?? 0) === 0 ? (
              <Empty message={t('influencer_payouts_empty')} />
            ) : (
              <PayoutsTable rows={statements.data!.data} showInfluencer={false} />
            )}
          </Section>
        )}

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
            {influencer.created_by_user && (
              <>
                {' '}
                · <StaffLink user={influencer.created_by_user} inline />
              </>
            )}
          </InfoRow>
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
