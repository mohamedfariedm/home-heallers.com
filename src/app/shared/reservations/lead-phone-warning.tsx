'use client';

import { useEffect, useState } from 'react';
import { useCustomerLookup } from '@/framework/customers';

function useDebouncedValue(value: string, delayMs = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export default function LeadPhoneWarning({ phone }: { phone?: string }) {
  const debounced = useDebouncedValue(phone?.trim() || '');
  const digits = debounced
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 1776))
    .replace(/\D+/g, '');
  const { data } = useCustomerLookup(digits.length >= 9 ? debounced : '', 'leads');
  const matches = data?.data ?? [];

  if (matches.length === 0) {
    return null;
  }

  const labels = matches
    .slice(0, 3)
    .map((match: { source: string; name: unknown; filter_name: string }) => {
      const source = match.source === 'inbound' ? 'Inbound' : 'Outbound';
      const name = typeof match.name === 'string' ? match.name : match.filter_name;
      return `${source}: ${name}`;
    })
    .join(', ');

  return (
    <p className="mt-1 text-sm text-amber-700">
      This phone already exists in customer support ({labels}). You can still save.
    </p>
  );
}
