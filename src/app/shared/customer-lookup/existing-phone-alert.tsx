'use client';

import { PiWarningCircle } from 'react-icons/pi';
import { useTranslation } from 'react-i18next';
import { useExistingPhone } from '@/framework/customer-lookup';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import LookupDetails from './lookup-details';

type Props = {
  /** Number being typed. */
  mobile?: string;
  /** Existing patient picked instead of typing a number. */
  clientId?: string;
  /** Lead this booking is made from; it is not a duplicate of itself. */
  exceptLeadId?: number | string;
};

/** Tells the booking staff that the number is already in Inbound or Outbound. */
export default function ExistingPhoneAlert({
  mobile = '',
  clientId,
  exceptLeadId,
}: Props) {
  const { t } = useTranslation('reservations');
  const debouncedMobile = useDebouncedValue(mobile, 300);
  const { data, isError } = useExistingPhone({
    mobile: debouncedMobile,
    clientId,
    exceptLeadId,
  });

  // The number changed and the answer on hand belongs to the previous one.
  if (!clientId && debouncedMobile !== mobile) return null;

  if (isError) {
    return (
      <p className="col-span-full text-xs text-gray-500">
        {t('existing_phone_check_failed')}
      </p>
    );
  }

  if (!data?.registered) return null;

  const sections = [
    { key: 'inbound', label: t('existing_phone_inbound'), ...data.inbound },
    { key: 'outbound', label: t('existing_phone_outbound'), ...data.outbound },
  ].filter((section) => section.count > 0);

  return (
    <div
      role="alert"
      className="col-span-full flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
    >
      <PiWarningCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
      <div className="min-w-0 space-y-1">
        <p className="font-semibold">{t('existing_phone_title')}</p>
        <ul className="space-y-0.5">
          {sections.map(({ key, label, count, latest }) => (
            <li key={key}>
              <span className="font-medium">
                {label} ({count})
              </span>
              {latest ? (
                <span className="text-amber-800">
                  {': '}
                  <LookupDetails
                    parts={[
                      latest.name,
                      `#${latest.id}`,
                      latest.status,
                      latest.assigned_to,
                      latest.created_at,
                    ]}
                  />
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
