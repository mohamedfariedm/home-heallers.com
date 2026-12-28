'use client';

import React from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { routes } from '@/config/routes';
import type { ReferralPayout } from '@/types/referrals';
import { formatDate, formatMoney } from './format';
import { DownloadStatementButton } from './payout-steps';
import { StatusBadge, Table, Td } from './ui';

/** Statements with what to do next on each one. Used on the statements and influencer pages. */
export default function PayoutsTable({ rows, showInfluencer = true }: { rows: ReferralPayout[]; showInfluencer?: boolean }) {
  const { t, i18n } = useTranslation('referrals');
  const locale = i18n.language;

  return (
    <Table
      minWidth={760}
      head={[
        t('statement'),
        ...(showInfluencer ? [t('col_influencer')] : []),
        t('field_period'),
        t('col_total'),
        t('col_status'),
        t('col_next_step'),
        t('col_statement_file'),
      ]}
    >
      {rows.map((row) => (
        <tr key={row.id}>
          <Td>
            <Link href={routes.referrals.payout(row.id)} className="font-semibold text-[#143087] hover:underline">
              #{row.id}
            </Link>
          </Td>
          {showInfluencer && (
            <Td>
              <Link href={routes.referrals.influencer(row.influencer.id)} className="hover:underline">
                {row.influencer.name || `#${row.influencer.id}`}
              </Link>
            </Td>
          )}
          <Td>
            <span dir="ltr">{row.period}</span>
          </Td>
          <Td className="whitespace-nowrap font-semibold">{formatMoney(row.total, locale, row.currency)}</Td>
          <Td>
            <StatusBadge kind="payout" value={row.status} />
          </Td>
          <Td>
            {row.status === 'paid' ? (
              <div className="text-xs text-gray-500">
                <div>{t('payout_next_paid', { date: formatDate(row.paid_at, locale, false) })}</div>
                {row.transfer_reference && <bdi>{row.transfer_reference}</bdi>}
              </div>
            ) : (
              <Link
                href={routes.referrals.payout(row.id)}
                className="inline-flex whitespace-nowrap rounded-md bg-[#143087] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0F2466]"
              >
                {t(`payout_next_${row.status}`)}
              </Link>
            )}
          </Td>
          <Td>
            <DownloadStatementButton payout={row} size="sm" />
          </Td>
        </tr>
      ))}
    </Table>
  );
}
