'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { PiMagnifyingGlass, PiXBold } from 'react-icons/pi';
import client from '@/framework/utils';
import {
  LOOKUP_MIN_LENGTH,
  useCustomerLookup,
  type LookupLead,
} from '@/framework/customer-lookup';
import { routes } from '@/config/routes';
import { usePermissions } from '@/context/PermissionsContext';
import { useClickAway } from '@/hooks/use-click-away';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { resolveCustomerSupportKanbanPermissions } from '@/app/shared/customer-suport/permissions';
import { resolveReservationsPermissions } from '@/app/shared/reservations/permissions';
import KanbanCardModal from '@/app/shared/customer-suport/kanban-card-modal';
import KanbanCardViewModal from '@/app/shared/customer-suport/kanban-card-view-modal';
import ReservationViewModal from '@/app/shared/reservations/reservation-view-modal';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import cn from '@/utils/class-names';
import LookupDetails from './lookup-details';

type Row = {
  key: string;
  name: string;
  details: (string | null)[];
  /** Missing when the user may see the row but not open the record. */
  open?: () => Promise<void> | void;
};

const LISTBOX_ID = 'customer-lookup-results';

const firstRecord = (response: any) =>
  Array.isArray(response?.data) ? response.data[0] : response?.data;

/**
 * Finds a customer by the first letters of the name or the first digits of the
 * mobile, in Inbound, Outbound, Reservations and patient accounts at once, and
 * opens the record that was picked. It ignores the filters of the page.
 */
export default function CustomerLookupSearch({
  className,
}: {
  className?: string;
}) {
  const { t } = useTranslation('pages');
  const router = useRouter();
  const { openModal } = useModal();
  const { permissions } = usePermissions();
  const [term, setTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isOpening, setIsOpening] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const trimmed = term.trim();
  const debounced = useDebouncedValue(trimmed, 300);
  const { data, isFetching, isError } = useCustomerLookup(debounced);
  const isPending = debounced !== trimmed || isFetching;

  useClickAway(containerRef, () => setIsOpen(false));

  const reservationPermissions = resolveReservationsPermissions(permissions);

  const leadRow = (lead: LookupLead): Row => {
    const perms = resolveCustomerSupportKanbanPermissions(
      permissions,
      lead.type
    );

    return {
      key: `lead-${lead.id}`,
      name: lead.name || `#${lead.id}`,
      details: [lead.mobile, lead.status, lead.assigned_to, lead.created_at],
      open:
        perms.update || perms.viewDetails
          ? async () => {
              const item = firstRecord(
                await client.customerSupport.findOne(lead.id)
              );
              openModal(
                perms.update
                  ? {
                      view: (
                        <KanbanCardModal
                          item={item}
                          canEdit
                          supportType={lead.type}
                        />
                      ),
                      customSize: '90vw',
                    }
                  : {
                      view: <KanbanCardViewModal item={item} />,
                      customSize: '1000px',
                    }
              );
            }
          : undefined,
    };
  };

  const groups: { label: string; rows: Row[] }[] = [
    {
      label: t('inbound_title'),
      rows: (data?.inbound ?? []).map(leadRow),
    },
    {
      label: t('outbound_title'),
      rows: (data?.outbound ?? []).map(leadRow),
    },
    {
      label: t('reservations_title'),
      rows: (data?.reservations ?? []).map((reservation) => ({
        key: `reservation-${reservation.id}`,
        name: resolveLocalizedName(reservation.name) || `#${reservation.id}`,
        details: [
          `#${reservation.id}`,
          reservation.mobile,
          reservation.status_label,
          reservation.created_at,
        ],
        open: async () => {
          const record = firstRecord(
            await client.reservations.findOne(reservation.id)
          );
          openModal({
            view: (
              <ReservationViewModal
                reservation={record}
                canEdit={reservationPermissions.edit}
                canSendPaymentWhatsapp={
                  reservationPermissions.sendPaymentWhatsapp
                }
                canSendInvoiceWhatsapp={
                  reservationPermissions.sendInvoiceWhatsapp
                }
              />
            ),
            customSize: '960px',
          });
        },
      })),
    },
    {
      label: t('customer_lookup_accounts'),
      rows: (data?.clients ?? []).map((account) => ({
        key: `client-${account.id}`,
        name: resolveLocalizedName(account.name) || `#${account.id}`,
        details: [account.mobile, account.created_at],
        open: () => router.push(routes.patients.detail(account.id)),
      })),
    },
  ].filter((group) => group.rows.length > 0);

  const rows = groups.flatMap((group) => group.rows);
  const showResults = isOpen && trimmed.length >= LOOKUP_MIN_LENGTH;

  const openRow = async (row?: Row) => {
    if (!row?.open || isOpening) return;
    setIsOpening(true);
    try {
      await row.open();
      setIsOpen(false);
    } catch (error: any) {
      toast.error(error?.message || t('customer_lookup_failed'));
    } finally {
      setIsOpening(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setIsOpen(false);
      return;
    }
    if (!showResults || isPending || rows.length === 0) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const start = activeIndex < 0 && step < 0 ? 0 : activeIndex;
      const next = (start + step + rows.length) % rows.length;
      setActiveIndex(next);
      document
        .getElementById(`${LISTBOX_ID}-${rows[next].key}`)
        ?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      openRow(rows[activeIndex]);
    }
  };

  const message = isPending
    ? t('customer_lookup_searching')
    : isError
      ? t('customer_lookup_failed')
      : rows.length === 0
        ? t('customer_lookup_empty')
        : null;

  return (
    <div ref={containerRef} className={cn('relative w-full max-w-xl', className)}>
      <PiMagnifyingGlass className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
      <input
        type="text"
        role="combobox"
        aria-label={t('customer_lookup_placeholder')}
        aria-expanded={showResults}
        aria-controls={LISTBOX_ID}
        aria-autocomplete="list"
        aria-activedescendant={
          showResults && rows[activeIndex]
            ? `${LISTBOX_ID}-${rows[activeIndex].key}`
            : undefined
        }
        autoComplete="off"
        maxLength={100}
        value={term}
        placeholder={t('customer_lookup_placeholder')}
        onFocus={() => setIsOpen(true)}
        onKeyDown={handleKeyDown}
        onChange={(event) => {
          setTerm(event.target.value);
          setActiveIndex(-1);
          setIsOpen(true);
        }}
        className="h-11 w-full rounded-xl border border-gray-200 bg-white pe-10 ps-10 text-sm text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-[#143087] focus:outline-none focus:ring-2 focus:ring-[#143087]/15"
      />
      {term ? (
        <button
          type="button"
          aria-label={t('customer_lookup_clear')}
          onClick={() => {
            setTerm('');
            setActiveIndex(-1);
          }}
          className="absolute end-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
        >
          <PiXBold className="h-3.5 w-3.5" />
        </button>
      ) : null}

      {showResults ? (
        <div
          id={LISTBOX_ID}
          role="listbox"
          aria-label={t('customer_lookup_placeholder')}
          className="absolute inset-x-0 top-full z-50 mt-1 max-h-96 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg"
        >
          {message ? (
            <p className="px-4 py-3 text-sm text-gray-500" role="status">
              {message}
            </p>
          ) : (
            groups.map((group) => (
              <div key={group.label} role="group" aria-label={group.label}>
                <p className="px-4 pb-1 pt-2 text-xs font-semibold text-[#143087]">
                  {group.label}
                </p>
                {group.rows.map((row) => {
                  const isActive = rows[activeIndex]?.key === row.key;
                  return (
                    <div
                      key={row.key}
                      id={`${LISTBOX_ID}-${row.key}`}
                      role="option"
                      aria-selected={isActive}
                      aria-disabled={!row.open || isOpening}
                      onClick={() => openRow(row)}
                      className={cn(
                        'px-4 py-2',
                        row.open
                          ? 'cursor-pointer hover:bg-blue-50'
                          : 'cursor-default opacity-70',
                        isActive && 'bg-blue-50',
                        isOpening && 'cursor-wait'
                      )}
                    >
                      <p className="truncate text-sm font-medium text-gray-900">
                        {row.name}
                      </p>
                      <p className="truncate text-xs text-gray-500">
                        <LookupDetails parts={row.details} />
                      </p>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
