'use client';

import { useEffect, useMemo, useState } from 'react';
import ReactSelect, { type StylesConfig } from 'react-select';
import { useDoctorPatients, type DoctorPatientRow } from '@/framework/doctors';
import { resolveLocalizedNameOrFallback } from '@/utils/resolve-localized-name';

type PatientOption = {
  value: number;
  label: string;
  completed: number;
  total: number;
};

type Props = {
  doctorId: string | number;
  /** Selected patient id (`history_client_id`). */
  value?: number;
  /** Session-date window, so the counts match the history list. */
  dateFrom?: string;
  dateTo?: string;
  onChange: (patientId: number | undefined) => void;
};

function patientLabel(row: DoctorPatientRow): string {
  return row.patient?.name
    ? resolveLocalizedNameOrFallback(row.patient.name)
    : `Patient #${row.patient?.id}`;
}

const styles: StylesConfig<PatientOption, false> = {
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
 * Searchable patient picker for the Doctor Overview history.
 * Options come from GET /doctors/{id}/patients (patients this doctor has sessions with)
 * and show how many sessions the doctor completed for each one.
 */
export default function DoctorPatientFilter({
  doctorId,
  value,
  dateFrom,
  dateTo,
  onChange,
}: Props) {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  // Keeps the label of the selected patient while the search narrows the option list.
  const [selected, setSelected] = useState<PatientOption | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setSearch(input.trim()), 300);
    return () => clearTimeout(t);
  }, [input]);

  const { data, isFetching } = useDoctorPatients(doctorId, {
    history_date_from: dateFrom,
    history_date_to: dateTo,
    search: search || undefined,
    sort_by: 'completed_sessions',
    sort_direction: 'desc',
    per_page: 50,
  });

  const options = useMemo<PatientOption[]>(
    () =>
      (data?.data ?? [])
        // Guest bookings have no patient record to filter on.
        .filter((row) => row.patient?.id != null)
        .map((row) => ({
          value: row.patient!.id,
          label: patientLabel(row),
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
          ? selected
          : { value, label: `Patient #${value}`, completed: 0, total: 0 }));

  return (
    <div className="min-w-[260px]">
      <label className="mb-1.5 block text-sm font-medium text-gray-700">
        Patient
      </label>
      <ReactSelect<PatientOption, false>
        instanceId="doctor-patient-filter"
        styles={styles}
        isClearable
        isLoading={isFetching}
        options={options}
        value={current}
        placeholder="All patients"
        noOptionsMessage={() => 'No patients found'}
        // Search is done by the API, not client-side.
        filterOption={null}
        inputValue={input}
        onInputChange={(text, meta) => {
          if (meta.action === 'input-change') setInput(text);
          if (meta.action === 'menu-close') setInput('');
        }}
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
