'use client';

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useReferralAuditLogs } from '@/framework/referrals';
import { buildQuery, formatDate } from './format';
import { Empty, LoadError, Loading, Pager, Table, Td, httpStatus, NoAccess } from './ui';

const PAGE_SIZE = 20;

export function auditValue(value: string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  return value.length > 120 ? `${value.slice(0, 120)}…` : value;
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
            <Td>{row.actor ? row.actor.name || `#${row.actor.id}` : t('actor_system')}</Td>
            <Td className="font-mono text-xs">{row.action}</Td>
            {showEntity && (
              <Td className="text-xs">
                {t(`entity_${row.entity_type}`, { defaultValue: row.entity_type })}
                {row.entity_id ? ` #${row.entity_id}` : ''}
              </Td>
            )}
            <Td className="font-mono text-xs">{row.field || '—'}</Td>
            <Td className="text-xs" >
              <span dir="auto">{auditValue(row.old_value)}</span>
            </Td>
            <Td className="text-xs">
              <span dir="auto">{auditValue(row.new_value)}</span>
            </Td>
            <Td className="text-xs">
              <span dir="auto">{row.reason || '—'}</span>
            </Td>
          </tr>
        ))}
      </Table>
      <Pager total={data?.total ?? 0} pageSize={PAGE_SIZE} page={page} onChange={setPage} />
    </div>
  );
}
