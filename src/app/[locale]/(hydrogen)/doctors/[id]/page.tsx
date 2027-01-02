'use client';

import Spinner from '@/components/ui/spinner';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useDoctor, type DoctorHistoryFilters } from '@/framework/doctors';
import DoctorProfileView from '@/app/shared/doctors/profile';
import { ActionIcon } from '@/components/ui/action-icon';
import { PiArrowLeftBold } from 'react-icons/pi';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function DoctorProfilePage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = params?.id as string;
  // ?patient=<id> opens the booking history already filtered on that patient
  // (used by the "Doctors" card on the patient profile).
  const patientParam = Number(searchParams?.get('patient'));
  const initialPatientId =
    Number.isInteger(patientParam) && patientParam > 0 ? patientParam : undefined;
  const [historyFilters, setHistoryFilters] = useState<DoctorHistoryFilters>(
    () => ({ history_client_id: initialPatientId })
  );
  const { data, isLoading, isFetching } = useDoctor(id, historyFilters);

  const { t } = useTranslation('pages');
  const doctor = useMemo(() => {
    if (!data) return null;
    return Array.isArray(data?.data) ? data.data[0] : (data?.data ?? data);
  }, [data]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <ActionIcon
          size="sm"
          variant="outline"
          onClick={() => router.back()}
          aria-label={t('back', 'Back')}
        >
          <PiArrowLeftBold className="h-4 w-4 rtl:rotate-180" />
        </ActionIcon>
        <h1 className="text-lg font-semibold">{t('doctor_profile', 'Doctor profile')}</h1>
      </div>

      {isLoading && !doctor ? (
        <div className="flex h-40 items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : doctor ? (
        <DoctorProfileView
          doctor={doctor}
          historyFilters={historyFilters}
          onHistoryFiltersChange={setHistoryFilters}
          isHistoryLoading={isFetching}
          defaultTab={initialPatientId ? 'history' : 'overview'}
        />
      ) : (
        <div className="rounded-lg border border-gray-200 p-6 text-center text-sm text-gray-600">
          No data found.
        </div>
      )}
    </div>
  );
}
