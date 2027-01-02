'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { PiTrashDuotone } from 'react-icons/pi';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCenters } from '@/framework/centers';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import { useTranslation } from 'react-i18next';
import { ACTUAL_PAYMENT_METHOD_OPTIONS } from '@/utils/actual-payment-method';

const PAYMENT_METHOD_PARAM = 'actual_payment_method_equal';

type FilterElementProps = {
  isFiltered: boolean;
  filters: { [key: string]: any };
  updateFilter: (columnId: string, filterValue: string | any[]) => void;
  handleReset: () => void;
  onDateChange?: (dates: { date_from?: string; date_to?: string }) => void;
  /** Immediately clear dates in the URL (sets all_dates=1). */
  onClearDates?: () => void;
  currentDates?: { date_from?: string; date_to?: string };
};

export default function FilterElement({
  handleReset,
  onDateChange,
  onClearDates,
  currentDates,
}: FilterElementProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: centersData } = useCenters('limit=500');

  const [dateFrom, setDateFrom] = useState(currentDates?.date_from || '');
  const [dateTo, setDateTo] = useState(currentDates?.date_to || '');
  const [billingType, setBillingType] = useState(
    searchParams.get('billing_type') || ''
  );
  const [centerId, setCenterId] = useState(searchParams.get('center_id') || '');
  const paymentMethod = searchParams.get(PAYMENT_METHOD_PARAM) || '';

  const centers = useMemo(() => {
    const list = centersData?.data ?? [];
    return Array.isArray(list) ? list : [];
  }, [centersData]);

  useEffect(() => {
    setDateFrom(currentDates?.date_from || '');
    setDateTo(currentDates?.date_to || '');
  }, [currentDates?.date_from, currentDates?.date_to]);

  useEffect(() => {
    setBillingType(searchParams.get('billing_type') || '');
    setCenterId(searchParams.get('center_id') || '');
  }, [searchParams]);

  const pushParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.set('page', '1');
    router.push(`?${params.toString()}`);
  };

  const handleDateChange = (field: 'date_from' | 'date_to', value: string) => {
    if (field === 'date_from') {
      setDateFrom(value);
    } else {
      setDateTo(value);
    }

    onDateChange?.({
      date_from: field === 'date_from' ? value || undefined : dateFrom || undefined,
      date_to: field === 'date_to' ? value || undefined : dateTo || undefined,
    });
  };

  const handleResetAll = () => {
    setDateFrom('');
    setDateTo('');
    setBillingType('');
    setCenterId('');
    onDateChange?.({ date_from: undefined, date_to: undefined });

    const params = new URLSearchParams(searchParams.toString());
    params.delete('billing_type');
    params.delete('center_id');
    params.delete(PAYMENT_METHOD_PARAM);
    params.set('page', '1');

    if (onClearDates) {
      onClearDates();
      router.push(`?${params.toString()}`);
      return;
    }

    handleReset();
    router.push(`?${params.toString()}`);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="date"
          value={dateFrom}
          onChange={(e) => handleDateChange('date_from', e.target.value)}
          placeholder={t('shared_date_from', 'Date From')}
          className="w-40"
          inputClassName="border-gray-200 dark:border-gray-700 focus:ring-[#143087] rounded-lg h-8 text-xs"
        />
        <Input
          type="date"
          value={dateTo}
          onChange={(e) => handleDateChange('date_to', e.target.value)}
          placeholder={t('shared_date_to', 'Date To')}
          className="w-40"
          inputClassName="border-gray-200 dark:border-gray-700 focus:ring-[#143087] rounded-lg h-8 text-xs"
        />
        <select
          value={billingType}
          onChange={(e) => {
            setBillingType(e.target.value);
            pushParam('billing_type', e.target.value);
          }}
          className="h-8 rounded-lg border border-gray-200 px-2 text-xs"
        >
          <option value="">{t('shared_billing_all', 'Billing: All')}</option>
          <option value="b2c">B2C</option>
          <option value="b2b">B2B</option>
        </select>
        <select
          value={centerId}
          onChange={(e) => {
            setCenterId(e.target.value);
            pushParam('center_id', e.target.value);
          }}
          className="h-8 max-w-[200px] rounded-lg border border-gray-200 px-2 text-xs"
        >
          <option value="">{t('shared_center_all', 'Center: All')}</option>
          {centers.map((c: any) => (
            <option key={c.id} value={c.id}>
              {c.code ? `${c.code} — ` : ''}
              {resolveLocalizedName(c.name)}
            </option>
          ))}
        </select>
        <select
          aria-label="Payment method"
          value={paymentMethod}
          onChange={(e) => pushParam(PAYMENT_METHOD_PARAM, e.target.value)}
          className="h-8 rounded-lg border border-gray-200 px-2 text-xs"
        >
          <option value="">Payment method: All</option>
          {ACTUAL_PAYMENT_METHOD_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {(dateFrom || dateTo || billingType || centerId || paymentMethod) && (
        <Button
          size="sm"
          onClick={handleResetAll}
          className="h-8 bg-gray-200/70"
          variant="flat"
        >
          <PiTrashDuotone className="me-1.5 h-[17px] w-[17px]" /> {t('shared_clear_filters', 'Clear Filters')}
        </Button>
      )}
    </>
  );
}
