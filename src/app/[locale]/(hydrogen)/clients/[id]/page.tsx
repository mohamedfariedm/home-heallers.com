'use client';

import Spinner from '@/components/ui/spinner';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { usePatient, type PatientHistoryFilters } from '@/framework/patients';
import PatientProfileView from '@/app/shared/patients/profile';
import { ActionIcon } from '@/components/ui/action-icon';
import { PiArrowLeftBold } from 'react-icons/pi';
import { useTranslation } from 'react-i18next';

export default function PatientProfilePage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = params?.id as string;
  // ?doctor=<id> opens the reservations already filtered on that doctor.
  const doctorParam = Number(searchParams?.get('doctor'));
  const initialDoctorId =
    Number.isInteger(doctorParam) && doctorParam > 0 ? doctorParam : undefined;
  const [historyFilters, setHistoryFilters] = useState<PatientHistoryFilters>(
    () => ({ history_doctor_id: initialDoctorId })
  );
  const hasFilters = Boolean(
    historyFilters.history_doctor_id ||
      historyFilters.history_date_from ||
      historyFilters.history_date_to
  );
  const { data, isLoading, isFetching } = usePatient(
    id,
    true,
    hasFilters ? historyFilters : undefined
  );

  const { t } = useTranslation('pages');
  const patient = useMemo(() => {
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
        <h1 className="text-lg font-semibold">{t('patient_profile', 'Patient profile')}</h1>
      </div>

      {isLoading && !patient ? (
        <div className="flex h-40 items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : patient ? (
        <PatientProfileView
          patient={patient}
          historyFilters={historyFilters}
          onHistoryFiltersChange={setHistoryFilters}
          isHistoryLoading={isFetching}
          defaultTab={initialDoctorId ? 'reservations' : 'overview'}
        />
      ) : (
        <div className="rounded-lg border border-gray-200 p-6 text-center text-sm text-gray-600">
          No data found.
        </div>
      )}
    </div>
  );
}
