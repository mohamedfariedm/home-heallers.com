'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import Spinner from '@/components/ui/spinner';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { useB2bSendPreview, useSendB2bInvoice } from '@/framework/b2b';
import type { B2bInvoice, B2bSendPreview } from '@/types/b2b';
import toast from 'react-hot-toast';

function SendForm({
  invoice,
  onClose,
}: {
  invoice: B2bInvoice;
  onClose: () => void;
}) {
  const { t } = useTranslation('b2b-invoices');
  const { data, isLoading, isError, error } = useB2bSendPreview(
    invoice.id,
    true
  );
  const { mutate: send, isPending } = useSendB2bInvoice();
  const [to, setTo] = useState('');

  const preview: B2bSendPreview | null =
    (data as any)?.data?.data ?? (data as any)?.data ?? data ?? null;

  useEffect(() => {
    if (preview?.to) setTo(preview.to);
  }, [preview?.to]);

  useEffect(() => {
    if (!isError) return;
    const code = (error as any)?.response?.data?.code;
    if (code === 'invoice_not_cleared') {
      toast.error('Invoice must be CLEARED before this action');
    } else if (code === 'no_destination') {
      toast.error('No WhatsApp destination on the center');
    }
  }, [isError, error]);

  const sourceLabel =
    preview?.to_source === 'finance_contact'
      ? t('source_finance_contact')
      : preview?.to_source === 'center_phone'
        ? t('source_center_phone')
        : preview?.to_source || '—';

  return (
    <div className="p-6">
      <Text className="mb-4 text-lg font-semibold">
        {t('send_preview_title')}
      </Text>

      {isLoading ? (
        <div className="flex justify-center py-10">
          <Spinner size="lg" />
        </div>
      ) : isError || !preview ? (
        <Text className="mb-4 text-sm text-red-600">
          {(error as any)?.response?.data?.message ||
            (error as any)?.message ||
            'Failed to load send preview'}
        </Text>
      ) : (
        <div className="space-y-3">
          <Input
            label={t('destination')}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          <div className="text-sm">
            <span className="text-gray-500">{t('destination_source')}: </span>
            {sourceLabel}
          </div>
          <div className="rounded border border-gray-100 bg-gray-50 p-3 text-sm whitespace-pre-wrap">
            <Text className="mb-1 text-xs font-medium text-gray-500">
              {t('message')}
            </Text>
            {preview.message}
          </div>
          {preview.pdf_url ? (
            <div className="text-sm">
              <span className="text-gray-500">{t('pdf_link')}: </span>
              <a
                href={preview.pdf_url}
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 hover:underline"
              >
                {preview.pdf_url}
              </a>
            </div>
          ) : null}
        </div>
      )}

      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          {t('cancel')}
        </Button>
        <Button
          isLoading={isPending}
          disabled={!to.trim() || isLoading || isError}
          onClick={() =>
            send(
              { id: invoice.id, to: to.trim() },
              { onSuccess: () => onClose() }
            )
          }
        >
          {t('confirm_send')}
        </Button>
      </div>
    </div>
  );
}

export default function SendWhatsAppButton({
  invoice,
  disabled,
}: {
  invoice: B2bInvoice;
  disabled?: boolean;
}) {
  const { t } = useTranslation('b2b-invoices');
  const { openModal, closeModal } = useModal();

  return (
    <Button
      variant="outline"
      disabled={disabled}
      title={disabled ? t('must_be_cleared') : undefined}
      onClick={() =>
        openModal({
          customSize: '560px',
          view: <SendForm invoice={invoice} onClose={closeModal} />,
        })
      }
    >
      {t('send_whatsapp')}
    </Button>
  );
}
