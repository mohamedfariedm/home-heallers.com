'use client';

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import StaffLink from '@/app/shared/staff-link';
import { useReferralAuditLogs } from '@/framework/referrals';
import { buildQuery, formatDate } from './format';
import { Empty, LoadError, Loading, Pager, Table, Td, httpStatus, NoAccess } from './ui';

const PAGE_SIZE = 20;

export function auditValue(value: string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  return value.length > 120 ? `${value.slice(0, 120)}…` : value;
}

type Translate = (key: string, opts?: any) => string;

export function actionLabel(action: string, t: Translate): string {
  if (action.startsWith('alert.')) return t('action_alert');
  return t(`action_${action.replace(/\./g, '_')}`, { defaultValue: action });
}

export function auditFieldLabel(field: string, t: Translate): string {
  return t(`audit_field_${field}`, { defaultValue: field });
}

/** The system writes some reasons as codes; people write them in their own words. */
export function auditReason(reason: string, t: Translate): string {
  return /^[a-z_]+$/.test(reason) ? t(`audit_reason_${reason}`, { defaultValue: reason }) : reason;
}

function fieldValue(field: string | null, value: string | null, t: Translate): string {
  if (field === 'commission_type' && value) return t(`commission_${value}`, { defaultValue: value });
  if (value === 'true') return t('yes');
  if (value === 'false') return t('no');
  return auditValue(value);
}

/** Audit rows for the given filters. Used by the audit page and the history tabs. */
export default function AuditLogTable({
  filters,
  showEntity = true,
}: {
  filters: Record<string, string | undefined>;
  showEntity?: boolean;
}) {
  const { t, i18n } = useTranslation('referrals');
  const [page, setPage] = useState(1);
  const filterKey = JSON.stringify(filters);

  React.useEffect(() => setPage(1), [filterKey]);

  const query = buildQuery({ ...filters, page, per_page: PAGE_SIZE });
  const { data, isLoading, error, refetch } = useReferralAuditLogs(query);

  if (httpStatus(error) === 403) return <NoAccess />;
  if (error) return <LoadError onRetry={() => refetch()} />;
  if (isLoading) return <Loading />;

  const rows = data?.data ?? [];
  if (rows.length === 0) return <Empty message={t('audit_empty')} />;

  const head = [
    t('audit_col_time'),
    t('audit_col_actor'),
    t('audit_col_action'),
    ...(showEntity ? [t('audit_col_entity')] : []),
    t('audit_col_field'),
    t('audit_col_old'),
    t('audit_col_new'),
    t('audit_col_reason'),
  ];

  return (
    <div className="space-y-3">
      <Table head={head} minWidth={showEntity ? 1100 : 900}>
        {rows.map((row) => (
          <tr key={row.id}>
            <Td className="whitespace-nowrap">{formatDate(row.created_at, i18n.language)}</Td>
            <Td>
              <StaffLink user={row.actor} fallback={t('actor_system')} />
            </Td>
            <Td className="text-xs">{actionLabel(row.action, t)}</Td>
            {showEntity && (
              <Td className="text-xs">
                {t(`entity_${row.entity_type}`, { defaultValue: row.entity_type })}
                {row.entity_id ? ` #${row.entity_id}` : ''}
              </Td>
            )}
            <Td className="text-xs">{row.field ? auditFieldLabel(row.field, t) : '—'}</Td>
            <Td className="text-xs" >
              <span dir="auto">{fieldValue(row.field, row.old_value, t)}</span>
            </Td>
            <Td className="text-xs">
              <span dir="auto">{fieldValue(row.field, row.new_value, t)}</span>
            </Td>
            <Td className="text-xs">
              <span dir="auto">{row.reason ? auditReason(row.reason, t) : '—'}</span>
            </Td>
          </tr>
        ))}
      </Table>
      <Pager total={data?.total ?? 0} pageSize={PAGE_SIZE} page={page} onChange={setPage} />
    </div>
  );
}
