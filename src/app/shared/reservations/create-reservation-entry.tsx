'use client';

import { useState } from 'react';
import {
  PiBuildings,
  PiUser,
  PiCaretRightBold,
  PiXBold,
} from 'react-icons/pi';
import { ActionIcon } from 'rizzui';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { useTranslation } from 'react-i18next';
import CreateOrUpdateReservation from './reservations-form';
import B2bReservationForm from './b2b-reservation-form';
import cn from '@/utils/class-names';

type BookingSource = 'choose' | 'b2c' | 'b2b';

/**
 * Entry for "Create Reservation": pick B2C (existing form) or B2B contract booking.
 * Editing existing reservations still opens CreateOrUpdateReservation directly.
 */
export default function CreateReservationEntry() {
  const { t } = useTranslation('reservations');
  const { closeModal } = useModal();
  const [source, setSource] = useState<BookingSource>('choose');

  if (source === 'b2c') {
    return <CreateOrUpdateReservation />;
  }

  if (source === 'b2b') {
    return <B2bReservationForm onBack={() => setSource('choose')} />;
  }

  const options = [
    {
      id: 'b2c' as const,
      icon: PiUser,
      title: t('booking_source_b2c', 'Direct patient (B2C)'),
      hint: t(
        'booking_source_b2c_hint',
        'Existing patient / guest booking flow'
      ),
    },
    {
      id: 'b2b' as const,
      icon: PiBuildings,
      title: t('booking_source_b2b', 'Contract (B2B)'),
      hint: t(
        'booking_source_b2b_hint',
        'Center contract booking with referral ID'
      ),
    },
  ];

  return (
    <div className="flex flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#143087] to-[#39519B] shadow">
            <PiBuildings className="h-5 w-5 text-white" />
          </div>
          <div>
            <h4 className="text-lg font-bold text-gray-900">
              {t('booking_source_title', 'Booking source')}
            </h4>
            <p className="mt-0.5 text-xs text-gray-400">
              {t(
                'booking_source_hint',
                'Choose how this reservation should be billed.'
              )}
            </p>
          </div>
        </div>
        <ActionIcon
          size="sm"
          variant="outline"
          onClick={closeModal}
          className="rounded-lg border-gray-200 text-gray-500 hover:border-[#143087]/40 hover:bg-blue-50 hover:text-[#143087]"
        >
          <PiXBold className="h-4 w-4" />
        </ActionIcon>
      </div>

      <div className="space-y-3 px-6 py-5">
        {options.map((option) => {
          const Icon = option.icon;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setSource(option.id)}
              className={cn(
                'group flex w-full items-center gap-4 rounded-xl border border-gray-200 bg-gray-50/50 p-4 text-left transition-all',
                'hover:border-[#143087]/40 hover:bg-blue-50/50 hover:shadow-sm'
              )}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#143087] to-[#39519B] text-white shadow">
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900">
                  {option.title}
                </p>
                <p className="mt-0.5 text-xs text-gray-500">{option.hint}</p>
              </div>
              <PiCaretRightBold className="h-4 w-4 shrink-0 text-gray-400 transition-colors group-hover:text-[#143087] rtl:rotate-180" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
