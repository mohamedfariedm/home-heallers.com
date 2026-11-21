'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Textarea } from '@/components/ui/textarea';
import { useVoidCenterReceipt } from '@/framework/centers';
import type { CenterReceipt } from '@/types/b2b';

type Props = {
  receipt: CenterReceipt;
  onClose: () => void;
};

export default function VoidReceiptModal({ receipt, onClose }: Props) {
  const { t } = useTranslation('center-account');
  const { mutate: voidReceipt, isPending } = useVoidCenterReceipt();
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);

  const trimmed = reason.trim();
  const reasonError =
    touched && !trimmed ? t('error_reason_required') : undefined;
  const canSubmit = !!trimmed && !isPending;

  const handleSubmit = () => {
    setTouched(true);
    if (!trimmed) return;
    voidReceipt(
      { receiptId: receipt.id, reason: trimmed },
      { onSuccess: () => onClose() }
    );
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6">
      <Text className="mb-1 text-lg font-semibold">
        {t('void_receipt_title')}
      </Text>
      <Text className="mb-4 text-sm text-gray-600">
        {t('void_receipt_hint', { number: receipt.receipt_number })}
      </Text>

      <Textarea
        label={`${t('void_reason')} *`}
        rows={3}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        error={reasonError}
      />

      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
          {t('cancel')}
        </Button>
        <Button
          type="button"
          color="danger"
          isLoading={isPending}
          disabled={!canSubmit}
          onClick={handleSubmit}
        >
          {t('confirm_void')}
        </Button>
      </div>
    </div>
  );
}
