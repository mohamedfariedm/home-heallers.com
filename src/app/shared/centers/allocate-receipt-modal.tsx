'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import {
  useAllocateCenterReceipt,
  useCenterAccountSummary,
} from '@/framework/centers';
import {
  autoAllocateReceipt,
  normalizeAllocationLines,
  toMoneyNumber,
  validateReceiptAllocations,
  type AllocationLine,
} from '@/utils/b2b/receipt-allocation';
import type { CenterOpenInvoice, CenterReceipt } from '@/types/b2b';
import ReceiptAllocationTable from './receipt-allocation-table';

type Props = {
  centerId: number;
  receipt: CenterReceipt;
  onClose: () => void;
};

function pickSummary(payload: any): { open_invoices?: CenterOpenInvoice[] } | null {
  if (!payload || typeof payload !== 'object') return null;
  const candidate = payload?.data?.data ?? payload?.data ?? payload;
  if (!candidate || typeof candidate !== 'object') return null;
  return candidate as { open_invoices?: CenterOpenInvoice[] };
}

export default function AllocateReceiptModal({
  centerId,
  receipt,
  onClose,
}: Props) {
  const { t } = useTranslation('center-account');
  const { mutate: allocateReceipt, isPending } = useAllocateCenterReceipt();
  const { data: summaryData, isLoading: summaryLoading } =
    useCenterAccountSummary(centerId);

  const openInvoices = useMemo<CenterOpenInvoice[]>(() => {
    const summary = pickSummary(summaryData);
    const list = summary?.open_invoices ?? [];
    return Array.isArray(list) ? list : [];
  }, [summaryData]);

  const unallocated = toMoneyNumber(receipt.unallocated_amount);
  const [allocations, setAllocations] = useState<AllocationLine[]>([]);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (initialized || summaryLoading) return;
    if (!openInvoices.length || unallocated <= 0) {
      setInitialized(true);
      return;
    }
    const plan = autoAllocateReceipt(unallocated, openInvoices);
    setAllocations(plan.allocations);
    setInitialized(true);
  }, [initialized, summaryLoading, openInvoices, unallocated]);

  const validation = useMemo(
    () =>
      validateReceiptAllocations({
        amount: unallocated,
        allocations,
        invoices: openInvoices,
      }),
    [unallocated, allocations, openInvoices]
  );

  const allocationError = useMemo(() => {
    const code = validation.errors[0]?.code;
    if (!code) return undefined;
    if (code === 'allocation_exceeds_receipt') {
      return t('error_allocation_exceeds_receipt');
    }
    if (code === 'allocation_exceeds_outstanding') {
      return t('error_allocation_exceeds_outstanding');
    }
    if (code === 'allocation_unknown_invoice') {
      return t('error_allocation_unknown_invoice');
    }
    if (code === 'allocation_invalid_amount') {
      return t('error_allocation_invalid_amount');
    }
    return undefined;
  }, [validation.errors, t]);

  const canSubmit =
    unallocated > 0 &&
    validation.valid &&
    validation.allocated_total > 0 &&
    !isPending;

  const handleAutoAllocate = () => {
    const plan = autoAllocateReceipt(unallocated, openInvoices);
    setAllocations(plan.allocations);
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    allocateReceipt(
      {
        receiptId: receipt.id,
        allocations: normalizeAllocationLines(allocations),
      },
      { onSuccess: () => onClose() }
    );
  };

  return (
    <div className="max-h-[85vh] overflow-y-auto rounded-lg border border-gray-200 bg-white p-6">
      <Text className="mb-1 text-lg font-semibold">
        {t('allocate_receipt_title')}
      </Text>
      <Text className="mb-4 text-sm text-gray-600">
        {t('allocate_receipt_hint', {
          number: receipt.receipt_number,
          amount: unallocated.toFixed(2),
        })}
      </Text>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Text className="text-sm font-semibold">{t('allocations_title')}</Text>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={unallocated <= 0 || !openInvoices.length}
          onClick={handleAutoAllocate}
        >
          {t('auto_allocate')}
        </Button>
      </div>

      {summaryLoading ? (
        <Text className="text-sm text-gray-500">{t('loading')}</Text>
      ) : (
        <ReceiptAllocationTable
          invoices={openInvoices}
          allocations={allocations}
          onChange={setAllocations}
          disabled={isPending}
        />
      )}

      <div className="mt-3 rounded border border-gray-100 bg-gray-50 p-3 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-600">{t('unallocated_available')}</span>
          <span className="font-medium">{unallocated.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">{t('allocated_total')}</span>
          <span className="font-medium">
            {validation.allocated_total.toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">{t('on_account_credit')}</span>
          <span className="font-medium">
            {validation.on_account_credit.toFixed(2)}
          </span>
        </div>
        {allocationError ? (
          <div className="mt-2 text-red-600">{allocationError}</div>
        ) : null}
      </div>

      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
          {t('cancel')}
        </Button>
        <Button
          type="button"
          isLoading={isPending}
          disabled={!canSubmit}
          onClick={handleSubmit}
        >
          {t('save_allocation')}
        </Button>
      </div>
    </div>
  );
}
