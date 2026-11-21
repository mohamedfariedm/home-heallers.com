'use client';

import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import type { CenterOpenInvoice } from '@/types/b2b';
import {
  MONEY_EPSILON,
  toMoneyNumber,
  type AllocationLine,
} from '@/utils/b2b/receipt-allocation';

type Props = {
  invoices: CenterOpenInvoice[];
  allocations: AllocationLine[];
  onChange: (allocations: AllocationLine[]) => void;
  disabled?: boolean;
};

export default function ReceiptAllocationTable({
  invoices,
  allocations,
  onChange,
  disabled,
}: Props) {
  const { t } = useTranslation('center-account');

  const amountFor = (invoiceId: number): number => {
    const line = allocations.find(
      (allocation) => Number(allocation.invoice_id) === Number(invoiceId)
    );
    return line ? toMoneyNumber(line.amount) : 0;
  };

  const updateAmount = (invoiceId: number, raw: string) => {
    const parsed = Number(raw);
    const next = allocations.filter(
      (allocation) => Number(allocation.invoice_id) !== Number(invoiceId)
    );

    if (raw !== '' && Number.isFinite(parsed) && parsed !== 0) {
      next.push({ invoice_id: invoiceId, amount: parsed });
    }

    onChange(next);
  };

  if (!invoices.length) {
    return (
      <Text className="rounded border border-gray-100 bg-gray-50 p-3 text-sm text-gray-600">
        {t('no_open_invoices')}
      </Text>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 text-left">
          <tr>
            <th className="px-3 py-2">{t('col_invoice')}</th>
            <th className="px-3 py-2">{t('col_due_date')}</th>
            <th className="px-3 py-2 text-end">{t('col_outstanding')}</th>
            <th className="px-3 py-2">{t('col_allocated_amount')}</th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((invoice) => {
            const outstanding = toMoneyNumber(invoice.outstanding);
            const allocated = amountFor(invoice.id);
            const exceedsOutstanding =
              allocated - outstanding > MONEY_EPSILON;

            return (
              <tr key={invoice.id} className="border-t border-gray-100">
                <td className="px-3 py-2 font-mono text-xs">
                  {invoice.invoice_number}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  {invoice.due_date || '—'}
                </td>
                <td className="px-3 py-2 text-end">
                  {outstanding.toFixed(2)}
                </td>
                <td className="px-3 py-2">
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    disabled={disabled}
                    value={allocated === 0 ? '' : String(allocated)}
                    onChange={(e) => updateAmount(invoice.id, e.target.value)}
                    error={
                      exceedsOutstanding
                        ? t('error_allocation_exceeds_outstanding')
                        : undefined
                    }
                    className="w-36"
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
