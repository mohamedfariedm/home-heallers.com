'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Select, {
  type InputActionMeta,
  type StylesConfig,
} from 'react-select';
import { usePatients } from '@/framework/patients';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import { useUiString } from '@/hooks/use-ui-string';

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

const PAGE_SIZE = 20;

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
  singleValue: (base) => ({
    ...base,
    color: '#111827',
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

function buildSearchQuery(term: string, page: number) {
  const params = new URLSearchParams();
  params.set('limit', String(PAGE_SIZE));
  params.set('page', String(page));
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

function useDebouncedValue(value: string, delayMs = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

/**
 * Searchable patient picker with server pagination on menu scroll.
 */
export default function PatientSelect({
  value,
  onChange,
  disabled = false,
  initialPatient,
  placeholder = 'Search patient by name or mobile...',
  error,
}: PatientSelectProps) {
  const ui = useUiString();
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);
  const [listed, setListed] = useState<PatientOption[]>([]);
  const [selectedOption, setSelectedOption] = useState<PatientOption | null>(
    null
  );
  const optionCache = useRef<Map<string, PatientOption>>(new Map());

  const debouncedSearch = useDebouncedValue(searchInput.trim(), 300);

  // Reset paging when the search term changes.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const query = useMemo(
    () => buildSearchQuery(debouncedSearch, page),
    [debouncedSearch, page]
  );
  const { data, isFetching } = usePatients(query);

  useEffect(() => {
    const rows = ((data?.data ?? []) as PatientLike[]).map(toOption);
    rows.forEach((option) => optionCache.current.set(option.value, option));

    setListed((prev) => {
      if (page === 1) return rows;
      const seen = new Set(prev.map((item) => item.value));
      return [...prev, ...rows.filter((item) => !seen.has(item.value))];
    });
  }, [data, page]);

  // Keep a stable selected option so the control never goes blank after pick.
  useEffect(() => {
    if (!value) {
      setSelectedOption(null);
      return;
    }

    const fromList = listed.find((option) => option.value === value);
    if (fromList) {
      setSelectedOption(fromList);
      optionCache.current.set(fromList.value, fromList);
      return;
    }

    const cached = optionCache.current.get(value);
    if (cached) {
      setSelectedOption(cached);
      return;
    }

    if (initialPatient?.id != null && String(initialPatient.id) === value) {
      const seeded = toOption(initialPatient);
      optionCache.current.set(seeded.value, seeded);
      setSelectedOption(seeded);
      return;
    }

    setSelectedOption({ value, label: `Patient #${value}` });
  }, [value, listed, initialPatient]);

  const options = useMemo(() => {
    const rows = [...listed];
    if (
      selectedOption &&
      !rows.some((row) => row.value === selectedOption.value)
    ) {
      rows.unshift(selectedOption);
    }
    if (initialPatient?.id != null) {
      const seeded = toOption(initialPatient);
      if (!rows.some((row) => row.value === seeded.value)) {
        rows.unshift(seeded);
      }
    }
    return rows;
  }, [listed, selectedOption, initialPatient]);

  const lastPage = Number(data?.meta?.last_page ?? 1);
  const hasMore = page < lastPage;

  const onInputChange = useCallback((input: string, meta: InputActionMeta) => {
    // Only track real typing. Clearing on set-value/menu-close keeps the
    // selected label visible (controlled inputValue must not stay as the
    // typed query after a pick).
    if (meta.action === 'input-change') {
      setSearchInput(input);
      return input;
    }
    if (
      meta.action === 'set-value' ||
      meta.action === 'menu-close' ||
      meta.action === 'input-blur'
    ) {
      setSearchInput('');
      return '';
    }
    return input;
  }, []);

  const handleChange = useCallback(
    (option: PatientOption | null) => {
      if (option) {
        optionCache.current.set(option.value, option);
        setSelectedOption(option);
        setSearchInput('');
        onChange(option.value);
        return;
      }
      setSelectedOption(null);
      setSearchInput('');
      onChange('');
    },
    [onChange]
  );

  const loadMore = useCallback(() => {
    if (isFetching || !hasMore) return;
    setPage((current) => current + 1);
  }, [isFetching, hasMore]);

  return (
    <div>
      <Select<PatientOption, false>
        instanceId="patient-select"
        isClearable
        isDisabled={disabled}
        isLoading={isFetching}
        options={options}
        value={selectedOption}
        // Keep input uncontrolled for set-value; only drive it while typing.
        inputValue={searchInput}
        onInputChange={onInputChange}
        onChange={handleChange}
        onMenuScrollToBottom={loadMore}
        filterOption={null}
        placeholder={isFetching && page === 1 ? ui('Loading patients...') : ui(placeholder)}
        noOptionsMessage={() =>
          debouncedSearch
            ? ui('No patients found')
            : ui('Type to search, or scroll for more')
        }
        loadingMessage={() =>
          page > 1 ? ui('Loading more patients...') : ui('Loading patients...')
        }
        menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
        styles={selectStyles}
      />
      {error ? <p className="mt-1 text-sm text-red-500">{error}</p> : null}
    </div>
  );
}
