'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { PiShareNetworkDuotone } from 'react-icons/pi';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { actionLabel, auditFieldLabel, auditReason, auditValue } from '@/app/shared/referrals/audit-log-table';
import { CalculationNote } from '@/app/shared/referrals/commission';
import StaffLink from '@/app/shared/staff-link';
import { formatDate, formatMoney, formatNumber, localized, personName } from '@/app/shared/referrals/format';
import { resolveReferralPermissions } from '@/app/shared/referrals/permissions';
import ReviewFlagDialog, { flagDetails } from '@/app/shared/referrals/review-dialog';
import {
  InfoRow,
  LoadError,
  Loading,
  NoAccess,
  Section,
  StatusBadge,
  httpStatus,
} from '@/app/shared/referrals/ui';
import AdminPageShell from '@/components/ui/admin-page-shell';
import { Button } from '@/components/ui/button';
import { routes } from '@/config/routes';
import { usePermissions } from '@/context/PermissionsContext';
import { useReferral } from '@/framework/referrals';
import type { TimelineEntry } from '@/types/referrals';

type TimelineGroup = { key: string; action: string; at: string | null; actor: TimelineEntry['actor']; rows: TimelineEntry[] };

/** Rows with the same action and time are one event. */
function groupTimeline(rows: TimelineEntry[]): TimelineGroup[] {
  const groups: TimelineGroup[] = [];
  rows.forEach((row) => {
    const last = groups[groups.length - 1];
    if (last && last.action === row.action && last.at === row.at) {
      last.rows.push(row);
    } else {
      groups.push({ key: `${row.action}-${row.at}-${groups.length}`, action: row.action, at: row.at, actor: row.actor, rows: [row] });
    }
  });
  return groups;
}

export default function ReferralDetailsPage() {
  const params = useParams();
  const id = params?.id as string;
  const { t, i18n } = useTranslation('referrals');
  const locale = i18n.language;
  const { permissions } = usePermissions();
  const access = resolveReferralPermissions(permissions);
  const { openModal } = useModal();
  const { data: referral, isLoading, error, refetch } = useReferral(access.view ? id : undefined);

  if (!access.view || httpStatus(error) === 403) return <NoAccess />;
  if (isLoading) return <Loading />;
  if (error || !referral) return <LoadError notFound={httpStatus(error) === 404} onRetry={() => refetch()} />;

  const { referrer, reward, coupon } = referral;
  const reservation = referral.qualifying_reservation;
  const openFlags = referral.risk_flags.filter((f) => f.status === 'open');
  const currency = reward?.currency || 'SAR';

  const referrerName = referrer ? personName(referrer.name, locale) || `#${referrer.owner_id}` : '—';
  const referrerHref =
    referrer?.type === 'influencer'
      ? routes.referrals.influencer(referrer.owner_id)
      : referrer?.type === 'client'
        ? routes.patients.detail(referrer.owner_id)
        : null;

  return (
    <AdminPageShell
      title={`${t('referral')} #${referral.id}`}
      description={t(`program_${referral.program_key}`, { defaultValue: referral.program_key })}
      icon={<PiShareNetworkDuotone />}
      status={<StatusBadge kind="referral" value={referral.status} />}
      breadcrumb={[
        { href: '/', name: t('home') },
        { href: routes.referrals.index, name: t('referrals_title') },
        { name: `#${referral.id}` },
      ]}
    >
      <div className="space-y-5">
        {openFlags.length > 0 && (
          <Section
            title={t('open_flags_title')}
            className="border-amber-300 bg-amber-50/60"
          >
            <p className="mb-3 text-sm text-amber-800">{t('open_flags_hint')}</p>
            <div className="space-y-2">
              {openFlags.map((flag) => (
                <div key={flag.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-white p-3">
                  <div className="text-sm">
                    <div className="font-medium text-gray-900">{localized(flag.reason_label, locale) || flag.reason}</div>
                    <div className="text-xs text-gray-500">
                      {flagDetails(flag, t)} {formatDate(flag.created_at, locale)}
                    </div>
                  </div>
                  {access.review && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => openModal({ view: <ReviewFlagDialog flag={flag} decision="approve" />, customSize: '520px' })}
                      >
                        {t('approve')}
                      </Button>
                      <Button
                        size="sm"
                        color="danger"
                        variant="outline"
                        onClick={() => openModal({ view: <ReviewFlagDialog flag={flag} decision="reject" />, customSize: '520px' })}
                      >
                        {t('reject')}
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Section>
        )}

        <div className="grid gap-5 lg:grid-cols-2">
          <Section title={t('referral_info')}>
            <InfoRow label={t('col_status')}>
              <StatusBadge kind="referral" value={referral.status} />
              {referral.cancelled_reason && (
                <span className="ms-2 text-xs text-gray-500">
                  {t(`cancel_reason_${referral.cancelled_reason}`, { defaultValue: referral.cancelled_reason })}
                </span>
              )}
            </InfoRow>
            <InfoRow label={t('col_inviter')}>
              {referrerHref ? (
                <Link href={referrerHref} className="text-[#143087] hover:underline">
                  {referrerName}
                </Link>
              ) : (
                referrerName
              )}
              {referrer && <span className="ms-2 text-xs text-gray-500">{t(`referrer_type_${referrer.type}`)}</span>}
            </InfoRow>
            <InfoRow label={t('col_code')}>
              <span className="font-mono">{referrer?.code || '—'}</span>
            </InfoRow>
            <InfoRow label={t('col_invitee')}>
              {referral.invitee.deleted ? (
                <span className="text-gray-500">{t('invitee_deleted')}</span>
              ) : (
                <Link href={routes.patients.detail(referral.invitee.id)} className="text-[#143087] hover:underline">
                  {personName(referral.invitee.name, locale) || `#${referral.invitee.id}`}
                </Link>
              )}
              {referral.invitee.mobile && (
                <span className="ms-2 text-xs text-gray-500" dir="ltr">
                  {referral.invitee.mobile}
                </span>
              )}
            </InfoRow>
            <InfoRow label={t('col_source')}>{t(`source_${referral.source}`)}</InfoRow>
            <InfoRow label={t('col_claimed')}>{formatDate(referral.claimed_at, locale)}</InfoRow>
            <InfoRow label={t('col_qualified')}>{formatDate(referral.qualified_at, locale)}</InfoRow>
            <InfoRow label={t('col_expires')}>{formatDate(referral.expires_at, locale)}</InfoRow>
            {referral.cancelled_at && (
              <InfoRow label={t('col_cancelled')}>{formatDate(referral.cancelled_at, locale)}</InfoRow>
            )}
            {referral.budget_reserved && Number(referral.budget_reserved) > 0 && (
              <InfoRow label={t('budget_reserved')}>{formatMoney(referral.budget_reserved, locale)}</InfoRow>
            )}
          </Section>

          <Section title={t('reward')}>
            {reward ? (
              <>
                <InfoRow label={t('col_reward')}>
                  {formatMoney(reward.amount, locale, currency)}
                  <div>
                    <CalculationNote calculation={reward.calculation} />
                  </div>
                </InfoRow>
                <InfoRow label={t('col_reward_status')}>
                  <StatusBadge kind="reward" value={reward.status} />
                  {reward.status_reason && (
                    <span className="ms-2 text-xs text-gray-500">
                      {t(`reward_reason_${reward.status_reason}`, { defaultValue: reward.status_reason })}
                    </span>
                  )}
                </InfoRow>
                <InfoRow label={t('reward_method')}>{t(`method_${reward.method}`)}</InfoRow>
                <InfoRow label={t('release_at')}>{formatDate(reward.release_at, locale)}</InfoRow>
                {reward.approved_at && <InfoRow label={t('approved_at')}>{formatDate(reward.approved_at, locale)}</InfoRow>}
                {reward.paid_at && <InfoRow label={t('paid_at')}>{formatDate(reward.paid_at, locale)}</InfoRow>}
                {reward.cancelled_at && <InfoRow label={t('col_cancelled')}>{formatDate(reward.cancelled_at, locale)}</InfoRow>}
                {reward.reversed_at && (
                  <InfoRow label={t('reversed')}>
                    {formatDate(reward.reversed_at, locale)} · {formatMoney(reward.reversed_amount, locale, currency)}
                  </InfoRow>
                )}
                {reward.payout_id && (
                  <InfoRow label={t('statement')}>
                    <Link href={routes.referrals.payout(reward.payout_id)} className="text-[#143087] hover:underline">
                      #{reward.payout_id}
                    </Link>
                  </InfoRow>
                )}
                {reward.wallet_bonus_grant_id && (
                  <InfoRow label={t('wallet_grant')}>#{reward.wallet_bonus_grant_id}</InfoRow>
                )}
              </>
            ) : (
              <p className="text-sm text-gray-500">
                {t('no_reward_yet')}
                {referral.terms?.referrer_reward_type === 'percent' &&
                  ` ${t('no_reward_yet_percent', {
                    percent: formatNumber(Number(referral.terms.referrer_reward_value), locale),
                  })}`}
              </p>
            )}
          </Section>

          <Section title={t('friend_coupon')}>
            {coupon ? (
              <>
                <InfoRow label={t('col_code')}>
                  <span className="font-mono">{coupon.code}</span>
                </InfoRow>
                <InfoRow label={t('col_status')}>{coupon.is_active ? t('coupon_active') : t('coupon_off')}</InfoRow>
                <InfoRow label={t('coupon_used')}>{coupon.used ? t('yes') : t('no')}</InfoRow>
                <InfoRow label={t('col_expires')}>{formatDate(coupon.ends_at, locale)}</InfoRow>
              </>
            ) : (
              <p className="text-sm text-gray-500">—</p>
            )}
          </Section>

          <Section title={t('qualifying_booking')}>
            {reservation ? (
              <>
                <InfoRow label={t('reservation')}>#{reservation.id}</InfoRow>
                <InfoRow label={t('col_status')}>{reservation.status || '—'}</InfoRow>
                <InfoRow label={t('payment_status')}>{reservation.payment_status || '—'}</InfoRow>
                <InfoRow label={t('total_amount')}>{formatMoney(reservation.total_amount, locale)}</InfoRow>
              </>
            ) : (
              <p className="text-sm text-gray-500">{t('no_booking_yet')}</p>
            )}
          </Section>
        </div>

        {referral.risk_flags.length > openFlags.length && (
          <Section title={t('reviewed_flags')}>
            <div className="space-y-2 text-sm">
              {referral.risk_flags
                .filter((f) => f.status !== 'open')
                .map((flag) => (
                  <div key={flag.id} className="flex flex-wrap items-center gap-3 border-b border-gray-100 pb-2">
                    <StatusBadge kind="flag" value={flag.status} />
                    <span>{localized(flag.reason_label, locale) || flag.reason}</span>
                    <span className="text-xs text-gray-500">{formatDate(flag.reviewed_at, locale)}</span>
                    {flag.note && <span className="text-xs text-gray-600" dir="auto">“{flag.note}”</span>}
                  </div>
                ))}
            </div>
          </Section>
        )}

        {referral.terms && (
          <Section title={t('frozen_terms')}>
            <p className="mb-2 text-xs text-gray-500">{t('frozen_terms_hint')}</p>
            <pre className="max-h-64 overflow-auto rounded-md bg-gray-50 p-3 text-xs text-gray-700" dir="ltr">
              {JSON.stringify(referral.terms, null, 2)}
            </pre>
          </Section>
        )}

        <Section title={t('timeline')}>
          {referral.timeline.length === 0 ? (
            <p className="text-sm text-gray-500">—</p>
          ) : (
            <ol className="relative space-y-4 border-s border-gray-200 ps-5">
              {groupTimeline(referral.timeline).map((group) => (
                <li key={group.key} className="relative">
                  <span className="absolute -start-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#143087]" />
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-medium text-gray-900">{actionLabel(group.action, t)}</span>
                    <span className="text-xs text-gray-500">
                      {formatDate(group.at, locale)} ·{' '}
                      <StaffLink user={group.actor} fallback={t('actor_system')} inline />
                    </span>
                  </div>
                  <ul className="mt-1 space-y-0.5 text-xs text-gray-600">
                    {group.rows.map((row, i) => (
                      <li key={i}>
                        {row.field && <span>{auditFieldLabel(row.field, t)}: </span>}
                        <span dir="auto">{auditValue(row.old_value)}</span> →{' '}
                        <span dir="auto">{auditValue(row.new_value)}</span>
                        {row.reason && (
                          <span className="ms-2 text-gray-500" dir="auto">
                            ({auditReason(row.reason, t)})
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          )}
        </Section>
      </div>
    </AdminPageShell>
  );
}
