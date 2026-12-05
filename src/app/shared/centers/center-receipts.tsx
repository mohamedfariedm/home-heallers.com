'use client';

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import Spinner from '@/components/ui/spinner';
import { useCenterReceipts } from '@/framework/centers';
import type { CenterReceipt } from '@/types/b2b';
import AllocateReceiptModal from './allocate-receipt-modal';
import RecordReceiptModal from './record-receipt-modal';
import VoidReceiptModal from './void-receipt-modal';

type Props = {
  centerId: number;
};

type Panel =
  | { type: 'record' }
  | { type: 'allocate'; receipt: CenterReceipt }
  | { type: 'void'; receipt: CenterReceipt }
  | null;

const METHOD_LABELS: Record<string, string> = {
  bank_transfer: 'method_bank_transfer',
  cheque: 'method_cheque',
  cash: 'method_cash',
  other: 'method_other',
};

function money(value: string | number | null | undefined): string {
  const parsed = Number(value ?? 0);
  return (Number.isFinite(parsed) ? parsed : 0).toFixed(2);
}

export default function CenterReceipts({ centerId }: Props) {
  const { t } = useTranslation('center-account');
  const [panel, setPanel] = useState<Panel>(null);

  const { data, isLoading, error } = useCenterReceipts(centerId, 'limit=100');

  const receipts = useMemo<CenterReceipt[]>(() => {
    const raw = (data as any)?.data?.data ?? (data as any)?.data ?? data ?? [];
    return Array.isArray(raw) ? (raw as CenterReceipt[]) : [];
  }, [data]);

  if (panel?.type === 'record') {
    return (
      <RecordReceiptModal
        centerId={centerId}
        onClose={() => setPanel(null)}
      />
    );
  }

  if (panel?.type === 'allocate') {
    return (
      <AllocateReceiptModal
        centerId={centerId}
        receipt={panel.receipt}
        onClose={() => setPanel(null)}
      />
    );
  }

  if (panel?.type === 'void') {
    return (
      <VoidReceiptModal
        receipt={panel.receipt}
        onClose={() => setPanel(null)}
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Text className="text-sm font-semibold">{t('receipts_title')}</Text>
        <Button
          type="button"
          size="sm"
          onClick={() => setPanel({ type: 'record' })}
        >
          {t('record_receipt')}
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Spinner size="lg" />
          </div>
        ) : error ? (
          <div className="px-3 py-6 text-center text-sm text-red-600">
            {(error as any)?.response?.data?.message ||
              (error as any)?.message ||
              t('receipts_failed')}
          </div>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left">
              <tr>
                <th className="px-3 py-2">{t('col_receipt_number')}</th>
                <th className="px-3 py-2">{t('col_received_at')}</th>
                <th className="px-3 py-2 text-end">{t('col_amount')}</th>
                <th className="px-3 py-2 text-end">{t('col_allocated')}</th>
                <th className="px-3 py-2 text-end">{t('col_unallocated')}</th>
                <th className="px-3 py-2">{t('col_method')}</th>
                <th className="px-3 py-2">{t('col_bank_reference')}</th>
                <th className="px-3 py-2">{t('col_created_by')}</th>
                <th className="px-3 py-2">{t('col_actions')}</th>
              </tr>
            </thead>
            <tbody>
              {receipts.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-3 py-6 text-center text-gray-500"
                  >
                    {t('empty_receipts')}
                  </td>
                </tr>
              ) : (
                receipts.map((receipt) => {
                  const unallocated = Number(receipt.unallocated_amount ?? 0);
                  const isVoided = !!receipt.voided_at;
                  return (
                    <tr key={receipt.id} className="border-t border-gray-100">
                      <td className="px-3 py-2 font-mono text-xs">
                        {receipt.receipt_number}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {receipt.received_at || '—'}
                      </td>
                      <td className="px-3 py-2 text-end">
                        {money(receipt.amount)}
                      </td>
                      <td className="px-3 py-2 text-end">
                        {money(receipt.allocated_amount)}
                      </td>
                      <td className="px-3 py-2 text-end">
                        {money(receipt.unallocated_amount)}
                      </td>
                      <td className="px-3 py-2">
                        {METHOD_LABELS[receipt.method]
                          ? t(METHOD_LABELS[receipt.method])
                          : receipt.method || '—'}
                      </td>
                      <td className="px-3 py-2">
                        {receipt.bank_reference || '—'}
                      </td>
                      <td className="px-3 py-2">
                        {receipt.created_by?.name || '—'}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-2">
                          {isVoided ? (
                            <span className="text-xs text-gray-500">
                              {t('voided')}
                            </span>
                          ) : (
                            <>
                              {unallocated > 0 ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    setPanel({ type: 'allocate', receipt })
                                  }
                                >
                                  {t('allocate')}
                                </Button>
                              ) : null}
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  setPanel({ type: 'void', receipt })
                                }
                              >
                                {t('void')}
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
