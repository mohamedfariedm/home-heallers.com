'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { FileInput } from '@/components/ui/file-input';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { Textarea } from '@/components/ui/textarea';
import {
  useCenterAccountSummary,
  useCreateCenterReceipt,
} from '@/framework/centers';
import { formatLocalYmd } from '@/utils/default-date-range';
import {
  autoAllocateReceipt,
  normalizeAllocationLines,
  toMoneyNumber,
  validateReceiptAllocations,
  type AllocationLine,
} from '@/utils/b2b/receipt-allocation';
import type { CenterOpenInvoice, ReceiptMethod } from '@/types/b2b';
import ReceiptAllocationTable from './receipt-allocation-table';

type Props = {
  centerId: number;
  onClose: () => void;
};

const METHODS: ReceiptMethod[] = [
  'bank_transfer',
  'cheque',
  'cash',
  'other',
];

function pickSummary(payload: any): { open_invoices?: CenterOpenInvoice[] } | null {
  if (!payload || typeof payload !== 'object') return null;
  const candidate = payload?.data?.data ?? payload?.data ?? payload;
  if (!candidate || typeof candidate !== 'object') return null;
  return candidate as { open_invoices?: CenterOpenInvoice[] };
}

export default function RecordReceiptModal({ centerId, onClose }: Props) {
  const { t } = useTranslation('center-account');
  const { mutate: createReceipt, isPending } = useCreateCenterReceipt(centerId);

  const { data: summaryData, isLoading: summaryLoading } =
    useCenterAccountSummary(centerId);

  const openInvoices = useMemo<CenterOpenInvoice[]>(() => {
    const summary = pickSummary(summaryData);
    const list = summary?.open_invoices ?? [];
    return Array.isArray(list) ? list : [];
  }, [summaryData]);

  const [amount, setAmount] = useState('');
  const [receivedAt, setReceivedAt] = useState(formatLocalYmd(new Date()));
  const [method, setMethod] = useState<ReceiptMethod>('bank_transfer');
  const [bankReference, setBankReference] = useState('');
  const [notes, setNotes] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [allocations, setAllocations] = useState<AllocationLine[]>([]);
  const [allocationsEdited, setAllocationsEdited] = useState(false);
  const [touched, setTouched] = useState(false);

  const amountNumber = toMoneyNumber(amount);

  useEffect(() => {
    if (allocationsEdited) return;
    if (amountNumber <= 0 || !openInvoices.length) {
      setAllocations([]);
      return;
    }
    const plan = autoAllocateReceipt(amountNumber, openInvoices);
    setAllocations(plan.allocations);
  }, [amountNumber, openInvoices, allocationsEdited]);

  const validation = useMemo(
    () =>
      validateReceiptAllocations({
        amount: amountNumber,
        allocations,
        invoices: openInvoices,
      }),
    [amountNumber, allocations, openInvoices]
  );

  const amountError =
    touched && amountNumber <= 0 ? t('error_amount_invalid') : undefined;
  const dateError = touched && !receivedAt ? t('error_date_required') : undefined;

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
    amountNumber > 0 &&
    !!receivedAt &&
    !!method &&
    validation.valid &&
    !isPending;

  const handleAutoAllocate = () => {
    const plan = autoAllocateReceipt(amountNumber, openInvoices);
    setAllocations(plan.allocations);
    setAllocationsEdited(false);
  };

  const handleAllocationsChange = (next: AllocationLine[]) => {
    setAllocationsEdited(true);
    setAllocations(next);
  };

  const handleSubmit = () => {
    setTouched(true);
    if (!canSubmit) return;

    createReceipt(
      {
        amount: amountNumber,
        received_at: receivedAt,
        method,
        bank_reference: bankReference.trim() || undefined,
        notes: notes.trim() || undefined,
        attachment,
        allocations: normalizeAllocationLines(allocations),
      },
      { onSuccess: () => onClose() }
    );
  };

  return (
    <div className="max-h-[85vh] overflow-y-auto rounded-lg border border-gray-200 bg-white p-6">
      <Text className="mb-4 text-lg font-semibold">
        {t('record_receipt_title')}
      </Text>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Input
          type="number"
          step="0.01"
          min="0"
          label={`${t('amount')} *`}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={amountError}
        />
        <Input
          type="date"
          label={`${t('received_at')} *`}
          value={receivedAt}
          onChange={(e) => setReceivedAt(e.target.value)}
          error={dateError}
        />
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {t('method')} *
          </label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as ReceiptMethod)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {METHODS.map((value) => (
              <option key={value} value={value}>
                {t(`method_${value}`)}
              </option>
            ))}
          </select>
        </div>
        <Input
          label={t('bank_reference')}
          value={bankReference}
          onChange={(e) => setBankReference(e.target.value)}
        />
      </div>

      <div className="mt-4 space-y-4">
        <Textarea
          label={t('notes')}
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <FileInput
          label={t('attachment')}
          accept="image/*,application/pdf"
          onChange={(e) => {
            const file = (e.target as HTMLInputElement).files?.[0] ?? null;
            setAttachment(file);
          }}
        />
      </div>

      <div className="mt-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Text className="text-sm font-semibold">{t('allocations_title')}</Text>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={amountNumber <= 0 || !openInvoices.length}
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
            onChange={handleAllocationsChange}
            disabled={isPending}
          />
        )}

        <div className="rounded border border-gray-100 bg-gray-50 p-3 text-sm">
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
      </div>

      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
          {t('cancel')}
        </Button>
        <Button type="button" isLoading={isPending} disabled={!canSubmit} onClick={handleSubmit}>
          {t('save_receipt')}
        </Button>
      </div>
    </div>
  );
}
