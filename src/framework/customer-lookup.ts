import { useQuery } from '@tanstack/react-query';
import client from '@/framework/utils';
import { routes } from '@/config/routes';

/** The API rejects shorter searches. */
export const LOOKUP_MIN_LENGTH = 2;

/** Shorter numbers are still being typed. */
const MIN_PHONE_DIGITS = 9;

export type LookupLead = {
  id: number;
  type: 'operation' | 'marketing';
  name: string | null;
  mobile: string | null;
  status: string | null;
  assigned_to: string | null;
  created_at: string | null;
};

export type LookupReservation = {
  id: number;
  name: unknown;
  mobile: string | null;
  status_label: string | null;
  created_at: string | null;
};

export type LookupClient = {
  id: number;
  name: unknown;
  mobile: string | null;
  created_at: string | null;
};

export type CustomerLookupResult = {
  inbound: LookupLead[];
  outbound: LookupLead[];
  reservations: LookupReservation[];
  clients: LookupClient[];
};

export type PhoneSection<T> = { count: number; latest: T | null };

export type ExistingPhoneResult = {
  registered: boolean;
  inbound: PhoneSection<LookupLead>;
  outbound: PhoneSection<LookupLead>;
  reservations: PhoneSection<LookupReservation>;
};

export function useCustomerLookup(term: string) {
  const q = term.trim();

  return useQuery<CustomerLookupResult, Error>({
    queryKey: [routes.customerLookup.index, q],
    queryFn: async () => {
      const response: any = await client.customerLookup.search(q);
      return response.data;
    },
    enabled: q.length >= LOOKUP_MIN_LENGTH,
    retry: false,
  });
}

/** Digits of a phone typed with Latin or Arabic numerals. */
export const countPhoneDigits = (value: string) =>
  (value.match(/[\d٠-٩۰-۹]/g) ?? []).length;

export function useExistingPhone({
  mobile,
  alternativePhones = [],
  clientId,
  exceptLeadId,
}: {
  mobile?: string;
  alternativePhones?: string[];
  clientId?: string;
  exceptLeadId?: number | string;
}) {
  const params: Record<string, string | string[]> = {};
  if (clientId) params.client_id = clientId;
  else if (mobile && countPhoneDigits(mobile) >= MIN_PHONE_DIGITS) {
    params.mobile = mobile.trim();
  }
  const others = alternativePhones.filter(
    (phone) => countPhoneDigits(phone) >= MIN_PHONE_DIGITS
  );
  if (others.length > 0) params.alternative_phones = others;
  const enabled = Object.keys(params).length > 0;
  if (exceptLeadId) params.except_lead_id = String(exceptLeadId);

  return useQuery<ExistingPhoneResult, Error>({
    queryKey: [routes.customerLookup.index, 'phone', params],
    queryFn: async () => {
      const response: any = await client.customerLookup.phone(params);
      return response.data;
    },
    enabled,
    retry: false,
  });
}
