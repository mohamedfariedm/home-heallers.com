'use client';

import { useState } from 'react';
import { PiXBold } from 'react-icons/pi';
import { Button } from '@/components/ui/button';
import { Title, Text } from '@/components/ui/text';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { useTranslation } from 'react-i18next';
import CreateOrUpdateReservation from './reservations-form';
import B2bReservationForm from './b2b-reservation-form';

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

  return (
    <div className="w-full max-w-md space-y-5 p-6">
      <div className="flex items-center justify-between">
        <Title as="h4" className="text-xl">
          {t('booking_source_title', 'Booking source')}
        </Title>
        <Button variant="text" onClick={closeModal} className="h-auto p-1">
          <PiXBold className="h-5 w-5" />
        </Button>
      </div>
      <Text className="text-sm text-gray-600">
        {t(
          'booking_source_hint',
          'Choose how this reservation should be billed.'
        )}
      </Text>
      <div className="grid gap-3">
        <Button
          type="button"
          size="lg"
          variant="outline"
          className="justify-start"
          onClick={() => setSource('b2c')}
        >
          <span className="flex flex-col items-start gap-0.5 text-left">
            <span className="font-semibold">
              {t('booking_source_b2c', 'Direct patient (B2C)')}
            </span>
            <span className="text-xs font-normal text-gray-500">
              {t(
                'booking_source_b2c_hint',
                'Existing patient / guest booking flow'
              )}
            </span>
          </span>
        </Button>
        <Button
          type="button"
          size="lg"
          variant="outline"
          className="justify-start"
          onClick={() => setSource('b2b')}
        >
          <span className="flex flex-col items-start gap-0.5 text-left">
            <span className="font-semibold">
              {t('booking_source_b2b', 'Contract (B2B)')}
            </span>
            <span className="text-xs font-normal text-gray-500">
              {t(
                'booking_source_b2b_hint',
                'Center contract booking with referral ID'
              )}
            </span>
          </span>
        </Button>
      </div>
    </div>
  );
}
