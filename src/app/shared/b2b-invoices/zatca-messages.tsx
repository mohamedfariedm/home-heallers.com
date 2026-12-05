'use client';

import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useModal } from '@/app/shared/modal-views/use-modal';

function formatMessage(item: unknown): string {
  if (typeof item === 'string') return item;
  if (item && typeof item === 'object') {
    const obj = item as Record<string, unknown>;
    if (typeof obj.message === 'string') return obj.message;
    if (typeof obj.code === 'string' && typeof obj.message === 'string') {
      return `${obj.code}: ${obj.message}`;
    }
    try {
      return JSON.stringify(item);
    } catch {
      return String(item);
    }
  }
  return String(item ?? '');
}

export function ZatcaMessagesButton({
  errors = [],
  warnings = [],
}: {
  errors?: unknown[];
  warnings?: unknown[];
}) {
  const { t } = useTranslation('b2b-invoices');
  const { openModal, closeModal } = useModal();
  const errList = Array.isArray(errors) ? errors : [];
  const warnList = Array.isArray(warnings) ? warnings : [];
  const count = errList.length + warnList.length;

  if (!count) return null;

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={() =>
        openModal({
          customSize: '560px',
          view: (
            <div className="p-6">
              <Text className="mb-4 text-lg font-semibold">
                {t('zatca_messages')}
              </Text>
              {errList.length > 0 ? (
                <div className="mb-4">
                  <Text className="mb-1 text-sm font-medium text-red-700">
                    {t('errors')}
                  </Text>
                  <ul className="list-inside list-disc space-y-1 text-sm text-red-800">
                    {errList.map((e, i) => (
                      <li key={`e-${i}`}>{formatMessage(e)}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {warnList.length > 0 ? (
                <div className="mb-4">
                  <Text className="mb-1 text-sm font-medium text-amber-800">
                    {t('warnings')}
                  </Text>
                  <ul className="list-inside list-disc space-y-1 text-sm text-amber-900">
                    {warnList.map((w, i) => (
                      <li key={`w-${i}`}>{formatMessage(w)}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="flex justify-end">
                <Button variant="outline" onClick={closeModal}>
                  {t('close')}
                </Button>
              </div>
            </div>
          ),
        })
      }
    >
      {t('zatca_messages')} ({count})
    </Button>
  );
}
