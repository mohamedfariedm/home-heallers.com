'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PiTrashDuotone } from 'react-icons/pi';
import { useCenters } from '@/framework/centers';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import { useUiString } from '@/hooks/use-ui-string';
import { ClearFiltersLabel } from '@/components/ui/clear-filters-label';

export default function B2bSessionsFilterElement() {
  const ui = useUiString();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: centersData } = useCenters('b2b_ready=1&limit=500');

  const [centerId, setCenterId] = useState(searchParams.get('center_id') || '');
  const [clientId, setClientId] = useState(searchParams.get('client_id') || '');
  const [from, setFrom] = useState(searchParams.get('from') || '');
  const [to, setTo] = useState(searchParams.get('to') || '');
  const [verified, setVerified] = useState(searchParams.get('verified') || '');
  const [billingStatus, setBillingStatus] = useState(
    searchParams.get('billing_status') || ''
  );

  const centers = useMemo(() => {
    const list = centersData?.data ?? [];
    return Array.isArray(list) ? list : [];
  }, [centersData]);

  useEffect(() => {
    setCenterId(searchParams.get('center_id') || '');
    setClientId(searchParams.get('client_id') || '');
    setFrom(searchParams.get('from') || '');
    setTo(searchParams.get('to') || '');
    setVerified(searchParams.get('verified') || '');
    setBillingStatus(searchParams.get('billing_status') || '');
  }, [searchParams]);

  const apply = (overrides: Record<string, string> = {}) => {
    const params = new URLSearchParams(searchParams.toString());
    const next = {
      center_id: centerId,
      client_id: clientId,
      from,
      to,
      verified,
      billing_status: billingStatus,
      ...overrides,
    };
    Object.entries(next).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    params.set('page', '1');
    router.push(`?${params.toString()}`);
  };

  const clearAll = () => {
    setCenterId('');
    setClientId('');
    setFrom('');
    setTo('');
    setVerified('');
    setBillingStatus('');
    const params = new URLSearchParams();
    params.set('page', '1');
    params.set('limit', searchParams.get('limit') || '20');
    router.push(`?${params.toString()}`);
  };

  return (
    <div className="flex flex-wrap items-end gap-2">
      <select
        value={centerId}
        onChange={(e) => {
          setCenterId(e.target.value);
          apply({ center_id: e.target.value });
        }}
        className="h-9 rounded-lg border border-gray-200 px-2 text-sm"
      >
        <option value="">{ui('All centers')}</option>
        {centers.map((c: any) => (
          <option key={c.id} value={c.id}>
            {c.code ? `${c.code} — ` : ''}
            {resolveLocalizedName(c.name)}
          </option>
        ))}
      </select>
      <Input
        placeholder={ui('Patient / client ID')}
        value={clientId}
        onChange={(e) => setClientId(e.target.value)}
        onBlur={() => apply()}
        className="w-40"
        inputClassName="h-9 text-sm"
      />
      <Input
        type="date"
        value={from}
        onChange={(e) => {
          setFrom(e.target.value);
          apply({ from: e.target.value });
        }}
        className="w-36"
        inputClassName="h-9 text-sm"
      />
      <Input
        type="date"
        value={to}
        onChange={(e) => {
          setTo(e.target.value);
          apply({ to: e.target.value });
        }}
        className="w-36"
        inputClassName="h-9 text-sm"
      />
      <select
        value={verified}
        onChange={(e) => {
          setVerified(e.target.value);
          apply({ verified: e.target.value });
        }}
        className="h-9 rounded-lg border border-gray-200 px-2 text-sm"
      >
        <option value="">{ui('Verified: All')}</option>
        <option value="1">{ui('Verified')}</option>
        <option value="0">{ui('Unverified')}</option>
      </select>
      <select
        value={billingStatus}
        onChange={(e) => {
          setBillingStatus(e.target.value);
          apply({ billing_status: e.target.value });
        }}
        className="h-9 rounded-lg border border-gray-200 px-2 text-sm"
      >
        <option value="">{ui('Billing: All')}</option>
        <option value="unbilled">{ui('Unbilled')}</option>
        <option value="invoiced">{ui('Invoiced')}</option>
        <option value="credited">{ui('Credited')}</option>
      </select>
      <Button size="sm" variant="flat" onClick={clearAll} className="h-9">
        <PiTrashDuotone className="me-1 h-4 w-4" /><ClearFiltersLabel /></Button>
    </div>
  );
}
