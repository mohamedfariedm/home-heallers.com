'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PiTrashDuotone } from 'react-icons/pi';
import { useCenters } from '@/framework/centers';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';

export default function B2bInvoicesFilterElement() {
  const { t } = useTranslation('b2b-invoices');
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: centersData } = useCenters('b2b_ready=1&limit=500');

  const [centerId, setCenterId] = useState(searchParams.get('center_id') || '');
  const [clientId, setClientId] = useState(searchParams.get('client_id') || '');
  const [from, setFrom] = useState(searchParams.get('from') || '');
  const [to, setTo] = useState(searchParams.get('to') || '');
  const [zatcaStatus, setZatcaStatus] = useState(
    searchParams.get('zatca_status') || ''
  );
  const [documentType, setDocumentType] = useState(
    searchParams.get('document_type') || ''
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
    setZatcaStatus(searchParams.get('zatca_status') || '');
    setDocumentType(searchParams.get('document_type') || '');
  }, [searchParams]);

  const apply = (overrides: Record<string, string> = {}) => {
    const params = new URLSearchParams(searchParams.toString());
    const next = {
      center_id: centerId,
      client_id: clientId,
      from,
      to,
      zatca_status: zatcaStatus,
      document_type: documentType,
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
    setZatcaStatus('');
    setDocumentType('');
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
        <option value="">{t('filter_all_centers')}</option>
        {centers.map((c: any) => (
          <option key={c.id} value={c.id}>
            {c.code ? `${c.code} — ` : ''}
            {resolveLocalizedName(c.name)}
          </option>
        ))}
      </select>
      <Input
        placeholder={t('filter_patient_id')}
        value={clientId}
        onChange={(e) => setClientId(e.target.value)}
        onBlur={() => apply()}
        className="w-44"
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
        value={zatcaStatus}
        onChange={(e) => {
          setZatcaStatus(e.target.value);
          apply({ zatca_status: e.target.value });
        }}
        className="h-9 rounded-lg border border-gray-200 px-2 text-sm"
      >
        <option value="">{t('filter_status_all')}</option>
        <option value="PENDING">{t('filter_status_pending')}</option>
        <option value="CLEARED">{t('filter_status_cleared')}</option>
        <option value="REJECTED">{t('filter_status_rejected')}</option>
      </select>
      <select
        value={documentType}
        onChange={(e) => {
          setDocumentType(e.target.value);
          apply({ document_type: e.target.value });
        }}
        className="h-9 rounded-lg border border-gray-200 px-2 text-sm"
      >
        <option value="">{t('filter_doc_all')}</option>
        <option value="INVOICE">{t('filter_doc_invoice')}</option>
        <option value="CREDIT_NOTE">{t('filter_doc_credit')}</option>
        <option value="DEBIT_NOTE">{t('filter_doc_debit')}</option>
      </select>
      <Button size="sm" variant="flat" onClick={clearAll} className="h-9">
        <PiTrashDuotone className="me-1 h-4 w-4" />
        {t('clear_filters')}
      </Button>
    </div>
  );
}
