'use client';

import Link from 'next/link';
import { Text } from '@/components/ui/text';
import { Badge } from '@/components/ui/badge';
import Spinner from '@/components/ui/spinner';
import { usePatientDoctors } from '@/framework/patients';
import { resolveLocalizedNameOrFallback } from '@/utils/resolve-localized-name';
import { routes } from '@/config/routes';

/**
 * Doctors who delivered sessions to this patient, with how many each one completed.
 * Each row links to the doctor's profile already filtered on this patient.
 */
export default function PatientDoctorsSection({
  patientId,
  dateFrom,
  dateTo,
}: {
  patientId: number | string;
  /** Session-date window of the reservations filter, so the cards match the list. */
  dateFrom?: string;
  dateTo?: string;
}) {
  const { data, isLoading, isError } = usePatientDoctors(patientId, true, {
    date_from: dateFrom,
    date_to: dateTo,
  });
  const rows = data?.data ?? [];
  const summary = data?.summary;

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Text className="text-base font-semibold">Doctors</Text>
        <Badge rounded="md" className="bg-gray-100">
          {summary?.doctors_count ?? rows.length}
        </Badge>
        {summary ? (
          <span className="text-sm text-gray-600">
            {summary.completed_sessions_count} completed of{' '}
            {summary.total_sessions_count} sessions
          </span>
        ) : null}
        {isLoading ? <Spinner size="sm" className="ms-2" /> : null}
      </div>

      {isError ? (
        <div className="rounded-lg border border-dashed border-gray-200 p-4 text-sm text-gray-600">
          Could not load the doctors for this patient.
        </div>
      ) : !isLoading && rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-200 p-4 text-sm text-gray-600">
          No doctor has delivered sessions to this patient yet.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((row) => {
            const doctorName = row.doctor.name
              ? resolveLocalizedNameOrFallback(row.doctor.name)
              : `Doctor #${row.doctor.id}`;
            return (
              <Link
                key={row.doctor.id}
                href={`${routes.doctors.detail(row.doctor.id)}?patient=${patientId}`}
                className="rounded-lg border border-gray-200 p-3 hover:bg-gray-50"
              >
                <div className="font-medium text-[#143087]">{doctorName}</div>
                <div className="mt-1 text-sm text-gray-700">
                  <span className="font-semibold">{row.completed_sessions}</span>{' '}
                  completed / {row.total_sessions} sessions
                </div>
                {row.last_session_date ? (
                  <div className="mt-0.5 text-xs text-gray-500">
                    Last session {row.last_session_date}
                  </div>
                ) : null}
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
