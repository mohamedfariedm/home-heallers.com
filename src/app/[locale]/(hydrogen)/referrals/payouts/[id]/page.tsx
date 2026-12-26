'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { PiDownloadSimpleBold, PiReceiptDuotone, PiWarningBold, PiXBold } from 'react-icons/pi';
import { useModal } from '@/app/shared/modal-views/use-modal';
import AuditLogTable from '@/app/shared/referrals/audit-log-table';
import { formatDate, formatMoney } from '@/app/shared/referrals/format';
import { CalculationNote } from '@/app/shared/referrals/commission';
import StaffLink from '@/app/shared/staff-link';
import { DownloadStatementButton, PayoutSteps } from '@/app/shared/referrals/payout-steps';
import { resolveReferralPermissions } from '@/app/shared/referrals/permissions';
import {
  FieldError,
  InfoRow,
  LoadError,
  Loading,
  NoAccess,
  ReferralLink,
  Section,
  StatusBadge,
  Table,
  Td,
  httpStatus,
} from '@/app/shared/referrals/ui';
import AdminPageShell, { adminPrimaryButtonClass } from '@/components/ui/admin-page-shell';
import { ActionIcon } from '@/components/ui/action-icon';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Text, Title } from '@/components/ui/text';
import { routes } from '@/config/routes';
import { usePermissions } from '@/context/PermissionsContext';
import {
  serverFieldErrors,
  serverMessage,
  usePayout,
  usePayoutAction,
  useReferralAuditLogs,
} from '@/framework/referrals';
import type { ReferralPayout } from '@/types/referrals';

function DialogHeader({ title }: { title: string }) {
  const { closeModal } = useModal();
  return (
    <div className="flex items-center justify-between">
      <Title as="h4" className="font-semibold">
        {title}
      </Title>
      <ActionIcon size="sm" variant="text" onClick={closeModal}>
        <PiXBold className="h-auto w-5" />
      </ActionIcon>
    </div>
  );
}

function ApproveDialog({ payout }: { payout: ReferralPayout }) {
  const { t, i18n } = useTranslation('referrals');
  const { closeModal } = useModal();
  const action = usePayoutAction();
  const [error, setError] = useState('');

  return (
    <div className="flex flex-col gap-4 p-6">
      <DialogHeader title={t('approve_payout_title')} />
      <Text className="text-sm text-gray-600">
        {t('approve_payout_explain', {
          name: payout.influencer.name || `#${payout.influencer.id}`,
          total: formatMoney(payout.total, i18n.language, payout.currency),
        })}
      </Text>
      <FieldError message={error} />
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={closeModal}>
          {t('cancel')}
        </Button>
        <Button
          isLoading={action.isPending}
          onClick={() =>
            action.mutate(
              { id: payout.id, action: 'approve' },
              {
                onSuccess: () => closeModal(),
                onError: (err) => {
                  const fields = serverFieldErrors(err);
                  setError(fields.approver || fields.total || fields.status || serverMessage(err, ''));
                },
              }
            )
          }
        >
          {t('approve')}
        </Button>
      </div>
    </div>
  );
}

function MarkPaidDialog({ payout }: { payout: ReferralPayout }) {
  const { t, i18n } = useTranslation('referrals');
  const { closeModal } = useModal();
  const action = usePayoutAction();
  const [reference, setReference] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      className="flex flex-col gap-4 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (!reference.trim()) {
          setError(t('reference_required'));
          return;
        }
        action.mutate(
          { id: payout.id, action: 'mark-paid', reference: reference.trim() },
          {
            onSuccess: () => closeModal(),
            onError: (err) => {
              const fields = serverFieldErrors(err);
              setError(fields.transfer_reference || fields.status || serverMessage(err, ''));
            },
          }
        );
      }}
    >
      <DialogHeader title={t('mark_paid_title')} />
      <Text className="text-sm text-gray-600">{t('mark_paid_explain')}</Text>
      <div className="rounded-md border border-gray-200 p-3 text-sm">
        {payout.influencer.name} · {payout.period} ·{' '}
        <span className="font-semibold">{formatMoney(payout.total, i18n.language, payout.currency)}</span>
      </div>
      <div>
        <Input
          label={t('field_transfer_reference')}
          dir="ltr"
          maxLength={120}
          value={reference}
          onChange={(e) => {
            setReference(e.target.value);
            setError('');
          }}
        />
        <FieldError message={error} />
      </div>
      <Checkbox label={t('mark_paid_confirm')} checked={confirmed} onChange={() => setConfirmed((v) => !v)} />
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={closeModal}>
          {t('cancel')}
        </Button>
        <Button type="submit" disabled={!confirmed} isLoading={action.isPending}>
          {t('mark_paid')}
        </Button>
      </div>
    </form>
  );
}

export default function PayoutDetailsPage() {
  const params = useParams();
  const id = params?.id as string;
  const { t, i18n } = useTranslation('referrals');
  const locale = i18n.language;
  const { permissions } = usePermissions();
  const access = resolveReferralPermissions(permissions);
  const { openModal } = useModal();
  const { data: payout, isLoading, error, refetch } = usePayout(access.payouts ? id : undefined);

  // A draft that lost a line after approval must not be transferred from an old copy.
  const reopened = useReferralAuditLogs(
    `entity_type=referral_payout&entity_id=${id}&action=payout.line_removed&per_page=1`,
    access.view && payout?.status === 'draft'
  );

  if (!access.payouts || httpStatus(error) === 403) return <NoAccess />;
  if (isLoading) return <Loading />;
  if (error || !payout) return <LoadError notFound={httpStatus(error) === 404} onRetry={() => refetch()} />;

  const lines = payout.lines ?? [];
  const wasReopened = payout.status === 'draft' && (reopened.data?.total ?? 0) > 0;

  const isEmpty = Number(payout.total) <= 0;

  return (
    <AdminPageShell
      title={`${t('statement')} #${payout.id}`}
      description={`${payout.influencer.name || ''} · ${payout.period}`}
      icon={<PiReceiptDuotone />}
      status={<StatusBadge kind="payout" value={payout.status} />}
      breadcrumb={[
        { href: '/', name: t('home') },
        { href: routes.referrals.payouts, name: t('payouts_title') },
        { name: `#${payout.id}` },
      ]}
      actions={
        <DownloadStatementButton payout={payout} />
      }
    >
      <div className="space-y-5">
        {wasReopened && (
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <PiWarningBold className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{t('reopened_warning')}</span>
          </div>
        )}
        <PayoutSteps
          status={payout.status}
          details={{
            draft: (
              <>
                {formatDate(payout.created_at, locale)} · <StaffLink user={payout.created_by} fallback={t('actor_monthly_job')} inline />
              </>
            ),
            approved: (
              <>
                {formatDate(payout.approved_at, locale)} · <StaffLink user={payout.approved_by} inline />
              </>
            ),
            paid: (
              <>
                {formatDate(payout.paid_at, locale)} · <StaffLink user={payout.paid_by} inline />
              </>
            ),
          }}
        />

        {payout.status !== 'paid' && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#143087]/30 bg-[#143087]/5 p-4">
            <div className="max-w-2xl">
              <div className="text-sm font-semibold text-gray-900">{t(`payout_now_${payout.status}`)}</div>
              <p className="mt-1 text-sm leading-6 text-gray-600">
                {payout.status === 'draft' && isEmpty
                  ? t('payout_now_empty')
                  : t(`payout_now_${payout.status}_body`, {
                      name: payout.influencer.name || `#${payout.influencer.id}`,
                      total: formatMoney(payout.total, locale, payout.currency),
                    })}
              </p>
            </div>
            {payout.status === 'draft' && !isEmpty && (
              <Button className={adminPrimaryButtonClass} onClick={() => openModal({ view: <ApproveDialog payout={payout} />, customSize: '480px' })}>
                {t('approve_payout_title')}
              </Button>
            )}
            {payout.status === 'approved' && (
              <Button className={adminPrimaryButtonClass} onClick={() => openModal({ view: <MarkPaidDialog payout={payout} />, customSize: '520px' })}>
                {t('mark_paid')}
              </Button>
            )}
          </div>
        )}

        <Section title={t('statement_info')}>
          <InfoRow label={t('col_influencer')}>
            <Link href={routes.referrals.influencer(payout.influencer.id)} className="text-[#143087] hover:underline">
              {payout.influencer.name || `#${payout.influencer.id}`}
            </Link>
          </InfoRow>
          <InfoRow label={t('field_period')}>
            <span className="font-mono">{payout.period}</span>
          </InfoRow>
          <InfoRow label={t('col_total')}>
            <span className="font-semibold">{formatMoney(payout.total, locale, payout.currency)}</span>
          </InfoRow>
          <InfoRow label={t('field_transfer_reference')}>
            <span className="font-mono">{payout.transfer_reference || '—'}</span>
          </InfoRow>
        </Section>

        <Section title={t('statement_lines')}>
          {lines.length === 0 ? (
            <p className="text-sm text-gray-500">{t('statement_no_lines')}</p>
          ) : (
            <Table head={[t('referral'), t('col_code'), t('col_claimed'), t('col_qualified'), t('col_amount'), t('col_note')]}>
              {lines.map((line) => {
                const negative = Number(line.amount) < 0;
                return (
                  <tr key={line.id} className={negative ? 'bg-red-50/50' : undefined}>
                    <Td>
                      <ReferralLink id={line.referral_id} />
                    </Td>
                    <Td className="font-mono text-xs">{line.code || '—'}</Td>
                    <Td className="whitespace-nowrap text-xs">{formatDate(line.claimed_at, locale)}</Td>
                    <Td className="whitespace-nowrap text-xs">{formatDate(line.qualified_at, locale)}</Td>
                    <Td className={negative ? 'font-semibold text-red-700' : 'font-semibold'}>
                      {formatMoney(line.amount, locale, payout.currency)}
                      <div className="font-normal">
                        <CalculationNote calculation={line.calculation} />
                      </div>
                    </Td>
                    <Td className="text-xs">{negative ? t('line_reversal') : line.note || '—'}</Td>
                  </tr>
                );
              })}
            </Table>
          )}
        </Section>

        {access.view && (
          <Section title={t('tab_history')}>
            <AuditLogTable showEntity={false} filters={{ entity_type: 'referral_payout', entity_id: String(payout.id) }} />
          </Section>
        )}
      </div>
    </AdminPageShell>
  );
}
