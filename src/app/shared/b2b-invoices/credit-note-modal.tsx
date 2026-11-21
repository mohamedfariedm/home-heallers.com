'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Text } from '@/components/ui/text';
import { Checkbox } from '@/components/ui/checkbox';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { useB2bCreditNote } from '@/framework/b2b';
import { routes } from '@/config/routes';
import type { B2bInvoice } from '@/types/b2b';

function CreditNoteForm({
  invoice,
  onClose,
}: {
  invoice: B2bInvoice;
  onClose: () => void;
}) {
  const { t } = useTranslation('b2b-invoices');
  const router = useRouter();
  const { mutate, isPending } = useB2bCreditNote();
  const sessions = useMemo(
    () => (Array.isArray(invoice.sessions) ? invoice.sessions : []),
    [invoice.sessions]
  );
  const lines = useMemo(
    () => (Array.isArray(invoice.lines) ? invoice.lines : []),
    [invoice.lines]
  );

  const [reason, setReason] = useState('');
  const [sessionAction, setSessionAction] = useState<'cancel' | 'rebill'>(
    'cancel'
  );
  const [selectedSessions, setSelectedSessions] = useState<number[]>([]);
  const [useLineAmounts, setUseLineAmounts] = useState(false);
  const [lineAmounts, setLineAmounts] = useState<
    Record<number, { quantity?: string; amount?: string }>
  >({});

  const toggleSession = (id: number) => {
    setSelectedSessions((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const submit = () => {
    if (!reason.trim()) return;
    const payload: Parameters<typeof mutate>[0]['input'] = {
      reason: reason.trim(),
    };

    if (useLineAmounts) {
      payload.lines = lines
        .filter((l) => l.id && lineAmounts[l.id!])
        .map((l) => {
          const vals = lineAmounts[l.id!];
          return {
            invoice_detail_id: l.id!,
            ...(vals.quantity
              ? { quantity: Number(vals.quantity) }
              : {}),
            ...(vals.amount ? { amount: vals.amount } : {}),
          };
        })
        .filter((l) => l.quantity != null || l.amount != null);
    } else if (selectedSessions.length) {
      payload.session_ids = selectedSessions;
      payload.session_action = sessionAction;
    }

    mutate(
      { id: invoice.id, input: payload },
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
      <Text className="mb-4 text-lg font-semibold">{t('credit_note')}</Text>
      <Textarea
        label={t('reason')}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="mb-3"
      />

      <div className="mb-3">
        <label className="mb-1 block text-sm font-medium">
          {t('session_action')}
        </label>
        <select
          value={sessionAction}
          onChange={(e) =>
            setSessionAction(e.target.value as 'cancel' | 'rebill')
          }
          className="h-10 w-full rounded-lg border border-gray-200 px-2 text-sm"
          disabled={useLineAmounts}
        >
          <option value="cancel">{t('session_action_cancel')}</option>
          <option value="rebill">{t('session_action_rebill')}</option>
        </select>
      </div>

      {!useLineAmounts && sessions.length > 0 ? (
        <div className="mb-3">
          <Text className="mb-2 text-sm font-medium">{t('choose_sessions')}</Text>
          <div className="max-h-40 space-y-1 overflow-y-auto rounded border border-gray-100 p-2">
            {sessions.map((s) => (
              <label
                key={s.id}
                className="flex items-center gap-2 text-sm"
              >
                <Checkbox
                  checked={selectedSessions.includes(s.id)}
                  onChange={() => toggleSession(s.id)}
                />
                <span>
                  #{s.id} · {s.date} · {s.client?.name}
                </span>
              </label>
            ))}
          </div>
        </div>
      ) : null}

      <label className="mb-3 flex items-center gap-2 text-sm">
        <Checkbox
          checked={useLineAmounts}
          onChange={() => setUseLineAmounts((v) => !v)}
        />
        {t('or_line_amounts')}
      </label>

      {useLineAmounts ? (
        <div className="mb-3 space-y-2">
          {lines.map((line) =>
            line.id ? (
              <div
                key={line.id}
                className="grid grid-cols-3 gap-2 rounded border border-gray-100 p-2 text-xs"
              >
                <div className="col-span-3 font-medium">
                  {t('invoice_detail_id')}: {line.id}
                </div>
                <Input
                  label={t('quantity')}
                  value={lineAmounts[line.id]?.quantity ?? ''}
                  onChange={(e) =>
                    setLineAmounts((prev) => ({
                      ...prev,
                      [line.id!]: {
                        ...prev[line.id!],
                        quantity: e.target.value,
                      },
                    }))
                  }
                />
                <Input
                  label={t('amount')}
                  value={lineAmounts[line.id]?.amount ?? ''}
                  onChange={(e) =>
                    setLineAmounts((prev) => ({
                      ...prev,
                      [line.id!]: {
                        ...prev[line.id!],
                        amount: e.target.value,
                      },
                    }))
                  }
                  className="col-span-2"
                />
              </div>
            ) : null
          )}
        </div>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          {t('cancel')}
        </Button>
        <Button
          isLoading={isPending}
          disabled={!reason.trim()}
          onClick={submit}
        >
          {t('issue_credit')}
        </Button>
      </div>
    </div>
  );
}

export default function CreditNoteButton({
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
          view: <CreditNoteForm invoice={invoice} onClose={closeModal} />,
        })
      }
    >
      {t('credit_note')}
    </Button>
  );
}
