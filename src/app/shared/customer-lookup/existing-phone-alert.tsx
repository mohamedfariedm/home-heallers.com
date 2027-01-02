'use client';

import { PiWarningCircle } from 'react-icons/pi';
import { useTranslation } from 'react-i18next';
import {
  useExistingPhone,
  type LookupLead,
  type LookupReservation,
} from '@/framework/customer-lookup';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import LookupDetails from './lookup-details';

const leadParts = (lead: LookupLead | null) =>
  lead && [
    lead.name,
    `#${lead.id}`,
    lead.status,
    lead.assigned_to,
    lead.created_at,
  ];

const reservationParts = (reservation?: LookupReservation | null) =>
  reservation && [
    resolveLocalizedName(reservation.name),
    `#${reservation.id}`,
    reservation.status_label,
    reservation.created_at,
  ];

type Props = {
  /** Number being typed. */
  mobile?: string;
  /** Extra numbers being typed next to it. */
  alternativePhones?: string[] | null;
  /** Existing patient picked instead of typing a number. */
  clientId?: string;
  /** Lead this booking is made from; it is not a duplicate of itself. */
  exceptLeadId?: number | string;
};

/**
 * Tells the staff that a number is already in Inbound, Outbound or a booking, so they
 * do not register the customer twice. It never blocks saving.
 */
export default function ExistingPhoneAlert({
  mobile = '',
  alternativePhones,
  clientId,
  exceptLeadId,
}: Props) {
  const { t } = useTranslation('reservations');
  // One string, so a new array with the same numbers does not restart the wait.
  const typed = JSON.stringify([mobile, ...(alternativePhones ?? [])]);
  const debouncedTyped = useDebouncedValue(typed, 300);
  const [debouncedMobile, ...debouncedOthers] = JSON.parse(
    debouncedTyped
  ) as string[];
  const { data, isError } = useExistingPhone({
    mobile: debouncedMobile,
    alternativePhones: debouncedOthers,
    clientId,
    exceptLeadId,
  });

  // A number changed and the answer on hand belongs to the previous ones.
  if (debouncedTyped !== typed) return null;

  if (isError) {
    return (
      <p className="col-span-full text-xs text-gray-500">
        {t('existing_phone_check_failed')}
      </p>
    );
  }

  if (!data?.registered) return null;

  const sections = [
    {
      key: 'inbound',
      label: t('existing_phone_inbound'),
      count: data.inbound.count,
      parts: leadParts(data.inbound.latest),
    },
    {
      key: 'outbound',
      label: t('existing_phone_outbound'),
      count: data.outbound.count,
      parts: leadParts(data.outbound.latest),
    },
    {
      key: 'reservations',
      label: t('existing_phone_reservations'),
      count: data.reservations?.count ?? 0,
      parts: reservationParts(data.reservations?.latest),
    },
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
          {sections.map(({ key, label, count, parts }) => (
            <li key={key}>
              <span className="font-medium">
                {label} ({count})
              </span>
              {parts ? (
                <span className="text-amber-800">
                  {': '}
                  <LookupDetails parts={parts} />
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
