import { useQuery } from '@tanstack/react-query';
import client from '@/framework/utils';

export type CustomerLookupScope = 'all' | 'patients' | 'inbound' | 'outbound' | 'leads';

export type CustomerLookupResult = {
  id: number;
  source: 'patients' | 'inbound' | 'outbound';
  type: string | null;
  name: { ar?: string; en?: string } | string | null;
  mobile: string | null;
  filter_name: string;
};

export function useCustomerLookup(query: string, scope: CustomerLookupScope) {
  const q = query.trim();

  return useQuery<{ data: CustomerLookupResult[] }, Error>({
    queryKey: ['customers-lookup', scope, q],
    queryFn: async () => {
      const response = (await client.customers.lookup(
        new URLSearchParams({ q, scope }).toString()
      )) as { data?: CustomerLookupResult[] };

      return { data: response?.data ?? [] };
    },
    enabled: q.length >= 2,
  });
}
