'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import Select, { type InputActionMeta, type StylesConfig } from 'react-select';
import { usePatients } from '@/framework/patients';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';

type PatientOption = {
  value: string;
  label: string;
  mobile?: string;
};

type PatientLike = {
  id?: number | string;
  name?: { en?: string; ar?: string } | string | null;
  mobile?: string | null;
};

type PatientSelectProps = {
  value?: string;
  onChange: (patientId: string) => void;
  disabled?: boolean;
  initialPatient?: PatientLike | null;
  placeholder?: string;
  error?: string;
};

const selectStyles: StylesConfig<PatientOption, false> = {
  control: (base, state) => ({
    ...base,
    minHeight: 42,
    borderRadius: 8,
    borderColor: state.isFocused ? '#143087' : '#d1d5db',
    boxShadow: state.isFocused ? '0 0 0 2px rgba(20,48,135,0.15)' : 'none',
    '&:hover': { borderColor: state.isFocused ? '#143087' : '#9ca3af' },
  }),
  menu: (base) => ({ ...base, zIndex: 60, borderRadius: 12 }),
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
  option: (base, state) => ({
    ...base,
    fontSize: 14,
    color: '#111827',
    backgroundColor: state.isSelected
      ? '#e8eefc'
      : state.isFocused
        ? '#f3f4f6'
        : 'white',
  }),
  placeholder: (base) => ({
    ...base,
    fontSize: 13,
    color: '#9ca3af',
  }),
};

function toOption(patient: PatientLike): PatientOption {
  const id = String(patient.id ?? '');
  const name = resolveLocalizedName(patient.name) || `Patient #${id}`;
  const mobile = patient.mobile ? String(patient.mobile) : '';
  return {
    value: id,
    label: mobile ? `${name} (${mobile})` : name,
    mobile,
  };
}

function buildSearchQuery(term: string) {
  const params = new URLSearchParams();
  params.set('limit', '50');
  params.set('page', '1');
  params.set('lite', '1');

  const q = term.trim();
  if (!q) return params.toString();

  if (q.includes('@')) {
    params.set('email_contain', q);
  } else if (/^\+?[\d\s-]{3,}$/.test(q)) {
    params.set('mobile_contain', q.replace(/[\s-]/g, ''));
  } else {
    params.set('name', q);
  }

  return params.toString();
}

function useDebouncedSearch(delayMs = 300) {
  const [debounced, setDebounced] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setSearch = useCallback(
    (next: string) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setDebounced(next), delayMs);
    },
    [delayMs]
  );

  return [debounced, setSearch] as const;
}

/**
 * Searchable patient picker for reservation/invoice forms.
 * Loads a lite page of patients and searches the API as the user types
 * (avoids loading every client into a native <select>).
 */
export default function PatientSelect({
  value,
  onChange,
  disabled = false,
  initialPatient,
  placeholder = 'Search patient by name or mobile...',
  error,
}: PatientSelectProps) {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useDebouncedSearch();
  const optionCache = useRef<Map<string, PatientOption>>(new Map());

  const query = useMemo(
    () => buildSearchQuery(debouncedSearch),
    [debouncedSearch]
  );
  const { data, isFetching } = usePatients(query);

  const options = useMemo(() => {
    const rows = ((data?.data ?? []) as PatientLike[]).map(toOption);
    rows.forEach((option) => optionCache.current.set(option.value, option));

    if (initialPatient?.id != null) {
      const seeded = toOption(initialPatient);
      optionCache.current.set(seeded.value, seeded);
      if (!rows.some((row) => row.value === seeded.value)) {
        rows.unshift(seeded);
      }
    }

    return rows;
  }, [data?.data, initialPatient]);

  const selected =
    value && value !== ''
      ? (options.find((option) => option.value === value) ??
        optionCache.current.get(value) ??
        (initialPatient?.id != null && String(initialPatient.id) === value
          ? toOption(initialPatient)
          : { value, label: `Patient #${value}` }))
      : null;

  const onInputChange = (input: string, meta: InputActionMeta) => {
    if (meta.action === 'input-change') {
      setSearchInput(input);
      setDebouncedSearch(input);
    }
    return input;
  };

  return (
    <div>
      <Select<PatientOption, false>
        instanceId="patient-select"
        isClearable
        isDisabled={disabled}
        isLoading={isFetching}
        options={options}
        value={selected}
        inputValue={searchInput}
        onInputChange={onInputChange}
        onChange={(option) => onChange(option?.value ?? '')}
        filterOption={null}
        placeholder={isFetching ? 'Loading patients...' : placeholder}
        noOptionsMessage={() =>
          debouncedSearch.trim() ? 'No patients found' : 'Type to search patients'
        }
        menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
        styles={selectStyles}
      />
      {error ? <p className="mt-1 text-sm text-red-500">{error}</p> : null}
    </div>
  );
}
