'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Input } from '@/components/ui/input';
import {
  type CustomerLookupResult,
  type CustomerLookupScope,
  useCustomerLookup,
} from '@/framework/customers';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';

type CustomerLookupProps = {
  scope: CustomerLookupScope;
  placeholder?: string;
};

function useDebouncedValue(value: string, delayMs = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

function sourceLabel(source: CustomerLookupResult['source']) {
  if (source === 'patients') return 'Patient';
  if (source === 'inbound') return 'Inbound';
  return 'Outbound';
}

export default function CustomerLookup({
  scope,
  placeholder = 'Search customer by name or phone',
}: CustomerLookupProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeName = searchParams.get('name') || '';
  const [input, setInput] = useState(activeName);
  const [open, setOpen] = useState(false);
  const debounced = useDebouncedValue(input);
  const { data, isFetching } = useCustomerLookup(debounced, scope);
  const results = data?.data ?? [];

  useEffect(() => {
    setInput(activeName);
  }, [activeName]);

  const applyFilter = (name: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (name) {
      params.set('name', name);
    } else {
      params.delete('name');
    }
    params.set('page', '1');
    router.push(`${pathname}?${params.toString()}`);
    setOpen(false);
  };

  const showMenu = open && debounced.trim().length >= 2;

  const emptyLabel = useMemo(() => {
    if (isFetching) return 'Searching...';
    return 'No matching customers';
  }, [isFetching]);

  return (
    <div className="relative mb-4 w-full max-w-xl">
      <Input
        value={input}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setInput(event.target.value);
          setOpen(true);
        }}
      />
      {activeName ? (
        <button
          type="button"
          className="mt-1 text-xs text-gray-500 underline"
          onClick={() => {
            setInput('');
            applyFilter('');
          }}
        >
          Clear customer filter
        </button>
      ) : null}
      {showMenu ? (
        <div className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-gray-200 bg-white shadow-lg">
          {results.length === 0 ? (
            <p className="px-3 py-2 text-sm text-gray-500">{emptyLabel}</p>
          ) : (
            results.map((result: CustomerLookupResult) => {
              const name =
                typeof result.name === 'string'
                  ? result.name
                  : resolveLocalizedName(result.name) || result.filter_name;
              return (
                <button
                  key={`${result.source}-${result.id}`}
                  type="button"
                  className="flex w-full flex-col items-start px-3 py-2 text-left hover:bg-gray-50"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setInput(result.filter_name);
                    applyFilter(result.filter_name);
                  }}
                >
                  <span className="text-sm text-gray-900">{name}</span>
                  <span className="text-xs text-gray-500">
                    {sourceLabel(result.source)}
                    {result.mobile ? ` · ${result.mobile}` : ''}
                  </span>
                </button>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}
