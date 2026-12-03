'use client';

import { useMemo, useState } from 'react';
import ReactSelect, { type StylesConfig } from 'react-select';
import { usePatientDoctors, type PatientDoctorRow } from '@/framework/patients';
import { resolveLocalizedNameOrFallback } from '@/utils/resolve-localized-name';

type DoctorOption = {
  value: number;
  label: string;
  completed: number;
  total: number;
};

type Props = {
  patientId: string | number;
  /** Selected doctor id (`history_doctor_id`). */
  value?: number;
  /** Session-date window, so the counts match the reservations list. */
  dateFrom?: string;
  dateTo?: string;
  onChange: (doctorId: number | undefined) => void;
};

function doctorLabel(row: PatientDoctorRow): string {
  return row.doctor.name
    ? resolveLocalizedNameOrFallback(row.doctor.name)
    : `Doctor #${row.doctor.id}`;
}

const styles: StylesConfig<DoctorOption, false> = {
  control: (base, state) => ({
    ...base,
    minHeight: 36,
    borderRadius: 12,
    borderColor: state.isFocused ? '#143087' : '#e5e7eb',
    boxShadow: state.isFocused ? '0 0 0 2px rgba(20,48,135,0.15)' : 'none',
    ':hover': { borderColor: '#143087' },
  }),
  menu: (base) => ({ ...base, zIndex: 30, borderRadius: 12 }),
};

/**
 * Searchable doctor picker for the Patient Overview reservations.
 * Options come from GET /clients/{id}/doctors (doctors who delivered sessions to this patient)
 * and show how many sessions each one completed. A patient has few doctors, so search is client-side.
 */
export default function PatientDoctorFilter({
  patientId,
  value,
  dateFrom,
  dateTo,
  onChange,
}: Props) {
  // Keeps the selected doctor's label if a date window drops them from the options.
  const [selected, setSelected] = useState<DoctorOption | null>(null);

  const { data, isFetching } = usePatientDoctors(patientId, true, {
    date_from: dateFrom,
    date_to: dateTo,
  });

  const options = useMemo<DoctorOption[]>(
    () =>
      (data?.data ?? []).map((row) => ({
        value: row.doctor.id,
        label: doctorLabel(row),
        completed: row.completed_sessions,
        total: row.total_sessions,
      })),
    [data?.data]
  );

  const current =
    value == null
      ? null
      : (options.find((o) => o.value === value) ??
        (selected?.value === value
          ? { ...selected, completed: 0, total: 0 }
          : { value, label: `Doctor #${value}`, completed: 0, total: 0 }));

  return (
    <div className="min-w-[260px]">
      <label className="mb-1.5 block text-sm font-medium text-gray-700">
        Doctor
      </label>
      <ReactSelect<DoctorOption, false>
        instanceId="patient-doctor-filter"
        styles={styles}
        isClearable
        isLoading={isFetching}
        options={options}
        value={current}
        placeholder="All doctors"
        noOptionsMessage={() => 'No doctors found'}
        formatOptionLabel={(option) => (
          <div className="flex items-center justify-between gap-3">
            <span className="truncate">{option.label}</span>
            {option.total > 0 ? (
              <span className="shrink-0 text-xs text-gray-500">
                {option.completed} completed / {option.total}
              </span>
            ) : null}
          </div>
        )}
        onChange={(option) => {
          setSelected(option ?? null);
          onChange(option?.value);
        }}
      />
    </div>
  );
}
