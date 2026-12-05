'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import Spinner from '@/components/ui/spinner';
import {
  useCenterStatementSendPreview,
  useSendCenterStatement,
} from '@/framework/centers';
import type { CenterStatementSendPreview } from '@/types/b2b';
import toast from 'react-hot-toast';

type Props = {
  centerId: number;
  centerName?: string;
  from: string;
  to: string;
};

function SendStatementForm({
  centerId,
  centerName,
  from,
  to,
  onClose,
}: Props & { onClose: () => void }) {
  const { t } = useTranslation('center-account');
  const param = useMemo(() => {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    return params.toString();
  }, [from, to]);
  const { data, isLoading, isError, error } = useCenterStatementSendPreview(
    centerId,
    param,
    true
  );
  const { mutate: send, isPending } = useSendCenterStatement();
  const [destination, setDestination] = useState('');

  const preview: CenterStatementSendPreview | null = useMemo(() => {
    const candidate = data?.data?.data ?? data?.data ?? data ?? null;
    if (!candidate || typeof candidate !== 'object') return null;
    return candidate as CenterStatementSendPreview;
  }, [data]);

  useEffect(() => {
    if (preview?.to) setDestination(preview.to);
  }, [preview?.to]);

  useEffect(() => {
    if (!isError) return;
    const code = (error as any)?.response?.data?.code;
    if (code === 'no_destination') {
      toast.error(t('error_no_destination'));
    }
  }, [isError, error, t]);

  const sourceLabel =
    preview?.to_source === 'finance_contact'
      ? t('source_finance_contact')
      : preview?.to_source === 'center_phone'
        ? t('source_center_phone')
        : preview?.to_source || '—';

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6">
      <Text className="mb-4 text-lg font-semibold">
        {t('send_statement_title')}
      </Text>

      {isLoading ? (
        <div className="flex justify-center py-10">
          <Spinner size="lg" />
        </div>
      ) : isError || !preview ? (
        <Text className="mb-4 text-sm text-red-600">
          {(error as any)?.response?.data?.message ||
            (error as any)?.message ||
            t('send_preview_failed')}
        </Text>
      ) : (
        <div className="space-y-3">
          {centerName ? (
            <div className="text-sm">
              <span className="text-gray-500">{t('center')}: </span>
              {centerName}
            </div>
          ) : null}
          <Input
            label={t('destination')}
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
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
        <Button variant="outline" onClick={onClose} disabled={isPending}>
          {t('cancel')}
        </Button>
        <Button
          isLoading={isPending}
          disabled={!destination.trim() || isLoading || isError}
          onClick={() =>
            send(
              {
                centerId,
                to: destination.trim(),
                from,
                to_date: to,
              },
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

export default function SendStatementButton({
  centerId,
  centerName,
  from,
  to,
}: Props) {
  const { t } = useTranslation('center-account');
  const [open, setOpen] = useState(false);

  return (
    <>
      {!open ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setOpen(true)}
        >
          {t('send_statement')}
        </Button>
      ) : null}
      {open ? (
        <div className="w-full basis-full">
          <SendStatementForm
            centerId={centerId}
            centerName={centerName}
            from={from}
            to={to}
            onClose={() => setOpen(false)}
          />
        </div>
      ) : null}
    </>
  );
}
