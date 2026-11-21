'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Text } from '@/components/ui/text';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { useB2bDebitNote } from '@/framework/b2b';
import { routes } from '@/config/routes';
import type { B2bInvoice } from '@/types/b2b';

type DebitLine = {
  description: string;
  service_id: string;
  quantity: string;
  unit_price_excl_vat: string;
};

function DebitNoteForm({
  invoice,
  onClose,
}: {
  invoice: B2bInvoice;
  onClose: () => void;
}) {
  const { t } = useTranslation('b2b-invoices');
  const router = useRouter();
  const { mutate, isPending } = useB2bDebitNote();
  const [reason, setReason] = useState('');
  const [lines, setLines] = useState<DebitLine[]>([
    {
      description: '',
      service_id: '',
      quantity: '1',
      unit_price_excl_vat: '',
    },
  ]);

  const updateLine = (index: number, patch: Partial<DebitLine>) => {
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, ...patch } : line))
    );
  };

  const submit = () => {
    if (!reason.trim()) return;
    const payloadLines = lines
      .filter(
        (l) =>
          l.description.trim() &&
          Number(l.quantity) > 0 &&
          l.unit_price_excl_vat !== ''
      )
      .map((l) => ({
        description: l.description.trim(),
        quantity: Number(l.quantity),
        unit_price_excl_vat: l.unit_price_excl_vat,
        ...(l.service_id ? { service_id: Number(l.service_id) } : {}),
      }));
    if (!payloadLines.length) return;

    mutate(
      {
        id: invoice.id,
        input: { reason: reason.trim(), lines: payloadLines },
      },
      {
        onSuccess: (data: any) => {
          onClose();
          if (data?.id) router.push(routes.b2bInvoices.detail(data.id));
        },
      }
    );
  };

  return (
    <div className="max-h-[85vh] overflow-y-auto p-6">
      <Text className="mb-4 text-lg font-semibold">{t('debit_note')}</Text>
      <Textarea
        label={t('reason')}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="mb-3"
      />

      <div className="mb-3 space-y-3">
        {lines.map((line, index) => (
          <div
            key={index}
            className="space-y-2 rounded border border-gray-100 p-3"
          >
            <Input
              label={t('description')}
              value={line.description}
              onChange={(e) =>
                updateLine(index, { description: e.target.value })
              }
            />
            <div className="grid gap-2 sm:grid-cols-3">
              <Input
                label={t('service_id')}
                value={line.service_id}
                onChange={(e) =>
                  updateLine(index, { service_id: e.target.value })
                }
              />
              <Input
                label={t('quantity')}
                type="number"
                value={line.quantity}
                onChange={(e) =>
                  updateLine(index, { quantity: e.target.value })
                }
              />
              <Input
                label={t('unit_price_excl_vat')}
                value={line.unit_price_excl_vat}
                onChange={(e) =>
                  updateLine(index, {
                    unit_price_excl_vat: e.target.value,
                  })
                }
              />
            </div>
          </div>
        ))}
      </div>

      <Button
        size="sm"
        variant="outline"
        className="mb-4"
        onClick={() =>
          setLines((prev) => [
            ...prev,
            {
              description: '',
              service_id: '',
              quantity: '1',
              unit_price_excl_vat: '',
            },
          ])
        }
      >
        {t('add_line')}
      </Button>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          {t('cancel')}
        </Button>
        <Button
          isLoading={isPending}
          disabled={!reason.trim()}
          onClick={submit}
        >
          {t('issue_debit')}
        </Button>
      </div>
    </div>
  );
}

export default function DebitNoteButton({
  invoice,
  disabled,
}: {
  invoice: B2bInvoice;
  disabled?: boolean;
}) {
  const { t } = useTranslation('b2b-invoices');
  const { openModal, closeModal } = useModal();

  if (invoice.document_type !== 'INVOICE') return null;

  return (
    <Button
      variant="outline"
      disabled={disabled}
      title={disabled ? t('must_be_cleared') : undefined}
      onClick={() =>
        openModal({
          customSize: '640px',
          view: <DebitNoteForm invoice={invoice} onClose={closeModal} />,
        })
      }
    >
      {t('debit_note')}
    </Button>
  );
}
