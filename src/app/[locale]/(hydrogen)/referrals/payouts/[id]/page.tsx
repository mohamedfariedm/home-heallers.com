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
import AdminPageShell from '@/components/ui/admin-page-shell';
import { ActionIcon } from '@/components/ui/action-icon';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Text, Title } from '@/components/ui/text';
import { routes } from '@/config/routes';
import { usePermissions } from '@/context/PermissionsContext';
import {
  downloadPayoutCsv,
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
  const [downloading, setDownloading] = useState(false);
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

  const download = async () => {
    setDownloading(true);
    try {
      await downloadPayoutCsv(payout);
    } catch (err) {
      toast.error(serverMessage(err, t('load_error')));
    } finally {
      setDownloading(false);
    }
  };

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
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="flex items-center gap-2" isLoading={downloading} onClick={download}>
            <PiDownloadSimpleBold className="h-4 w-4" />
            {t('export_csv')}
          </Button>
          {payout.status === 'draft' && (
            <Button onClick={() => openModal({ view: <ApproveDialog payout={payout} />, customSize: '480px' })}>
              {t('approve')}
            </Button>
          )}
          {payout.status === 'approved' && (
            <Button onClick={() => openModal({ view: <MarkPaidDialog payout={payout} />, customSize: '520px' })}>
              {t('mark_paid')}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-5">
        {wasReopened && (
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <PiWarningBold className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{t('reopened_warning')}</span>
          </div>
        )}
        {payout.status === 'draft' && <p className="text-xs text-gray-500">{t('four_eyes_hint')}</p>}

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
          <InfoRow label={t('col_created')}>
            {formatDate(payout.created_at, locale)} · {payout.created_by?.name || t('actor_monthly_job')}
          </InfoRow>
          <InfoRow label={t('approved_at')}>
            {payout.approved_at
              ? `${formatDate(payout.approved_at, locale)} · ${payout.approved_by?.name || `#${payout.approved_by?.id}`}`
              : '—'}
          </InfoRow>
          <InfoRow label={t('paid_at')}>
            {payout.paid_at
              ? `${formatDate(payout.paid_at, locale)} · ${payout.paid_by?.name || `#${payout.paid_by?.id}`}`
              : '—'}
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
