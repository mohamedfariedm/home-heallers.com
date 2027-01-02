'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import Spinner from '@/components/ui/spinner';
import { routes } from '@/config/routes';
import { useRetryB2bInvoice } from '@/framework/b2b';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import { localeRangeArrow } from '@/utils/locale-range-arrow';
import type { B2bInvoice } from '@/types/b2b';
import B2bInvoicesFilterElement from './filter-element';
import { B2bDocumentChip, B2bZatcaChip } from './status-chip';
import { ZatcaMessagesButton } from './zatca-messages';

const RETRYABLE = new Set(['REJECTED', 'FAILED']);

export default function B2bInvoicesTable({
  data = [],
  isLoading,
}: {
  data: B2bInvoice[];
  isLoading?: boolean;
}) {
  const { t } = useTranslation('b2b-invoices');
  const rows = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const { mutate: retry, isPending: retrying } = useRetryB2bInvoice();

  return (
    <div className="space-y-4">
      <B2bInvoicesFilterElement />

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Spinner size="lg" />
          </div>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left">
              <tr>
                <th className="px-3 py-2">{t('col_number')}</th>
                <th className="px-3 py-2">{t('col_type')}</th>
                <th className="px-3 py-2">{t('col_center')}</th>
                <th className="px-3 py-2">{t('col_beneficiary')}</th>
                <th className="px-3 py-2">{t('col_period')}</th>
                <th className="px-3 py-2">{t('col_total')}</th>
                <th className="px-3 py-2">{t('col_outstanding')}</th>
                <th className="px-3 py-2">{t('col_zatca')}</th>
                <th className="px-3 py-2">{t('col_actions')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-3 py-10 text-center text-gray-500"
                  >
                    {t('empty')}
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="border-t border-gray-100">
                    <td className="px-3 py-2 font-mono text-xs">
                      <Link
                        href={routes.b2bInvoices.detail(row.id)}
                        className="text-blue-600 hover:underline"
                      >
                        {row.invoice_number}
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      <B2bDocumentChip type={row.document_type} />
                    </td>
                    <td className="px-3 py-2">
                      {row.center?.code ? `${row.center.code} · ` : ''}
                      {resolveLocalizedName(row.center?.name)}
                    </td>
                    <td className="px-3 py-2">
                      {row.beneficiary_client?.name || '—'}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-xs">
                      {row.period_from && row.period_to
                        ? `${row.period_from} ${localeRangeArrow()} ${row.period_to}`
                        : '—'}
                    </td>
                    <td className="px-3 py-2">{row.total}</td>
                    <td className="px-3 py-2">{row.outstanding}</td>
                    <td className="px-3 py-2">
                      <div className="flex flex-col gap-1">
                        <B2bZatcaChip status={row.zatca_status} />
                        <ZatcaMessagesButton
                          errors={row.zatca_errors}
                          warnings={row.zatca_warnings}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-2">
                        <Link href={routes.b2bInvoices.detail(row.id)}>
                          <Button size="sm" variant="outline">
                            {t('view')}
                          </Button>
                        </Link>
                        {RETRYABLE.has(String(row.zatca_status)) ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={retrying}
                            onClick={() => retry(row.id)}
                          >
                            {t('retry')}
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
