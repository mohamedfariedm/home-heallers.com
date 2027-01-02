'use client';

import React from 'react';
import { PiTrashDuotone } from 'react-icons/pi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useMedia } from '@/hooks/use-media';
import DateFiled from '@/components/controlled-table/date-field';
import StatusField from '@/components/controlled-table/status-field';
import { formatDate } from '@/utils/format-date';
import { useTranslation } from 'react-i18next';
import { ACTUAL_PAYMENT_METHOD_OPTIONS } from '@/utils/actual-payment-method';

const statusOptions = [
  {
    value: 'active',
    name: 'active',
    label: (
      <div className="flex items-center">
        <Text className="ms-2 font-medium text-green-700">ACTIVE</Text>
      </div>
    ),
  },
  {
    value: 'inactive',
    name: 'inactive',
    label: (
      <div className="flex items-center">
        <Text className="ms-2 font-medium text-gray-500">INACTIVE</Text>
      </div>
    ),
  },
];

type FilterElementProps = {
  isFiltered: boolean;
  filters: { [key: string]: any };
  updateFilter: (columnId: string, filterValue: string | any[]) => void;
  handleReset: () => void;
};

export default function FilterElement({
  isFiltered,
  filters,
  updateFilter,
  handleReset,
}: FilterElementProps) {
  const { t } = useTranslation();
  const isMediumScreen = useMedia('(max-width: 1024px)', false);

  return (
    <div className="w-full rounded-lg border border-gray-200 bg-gray-50 p-4 md:p-5 shadow-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
        {/* 🧾 Invoice Number */}
        <Input
          placeholder={t('tables:invoice_number', 'Invoice Number')}
          className="h-9 w-full"
          value={filters['invoice_number'] ?? ''}
          onChange={(e) => updateFilter('invoice_number', e.target.value)}
        />

        {/* 👩 Customer Name */}
        <Input
          placeholder={t('tables:customer_name', 'Customer Name')}
          className="h-9 w-full"
          value={filters['customer_name'] ?? ''}
          onChange={(e) => updateFilter('customer_name', e.target.value)}
        />

        <Input
          placeholder={t('tables:category_name', 'Category Name')}
          className="h-9 w-full"
          value={filters['category_name'] ?? ''}
          onChange={(e) => updateFilter('category_name', e.target.value)}
        />

        {/* 🗓️ Invoice date range */}
        <DateFiled
          className="w-full"
          placeholderText={t('shared_date_from', 'Date From')}
          selected={
            filters['date_from'] ? new Date(filters['date_from']) : undefined
          }
          onChange={(date: Date | null) =>
            updateFilter(
              'date_from',
              date ? formatDate(date, 'YYYY-MM-DD') : ''
            )
          }
        />
        <DateFiled
          className="w-full"
          placeholderText={t('shared_date_to', 'Date To')}
          selected={
            filters['date_to'] ? new Date(filters['date_to']) : undefined
          }
          onChange={(date: Date | null) =>
            updateFilter(
              'date_to',
              date ? formatDate(date, 'YYYY-MM-DD') : ''
            )
          }
        />

        {/* 💳 Method the customer really used */}
        <select
          aria-label="Payment Method"
          value={filters['actual_payment_method'] ?? ''}
          onChange={(e) => updateFilter('actual_payment_method', e.target.value)}
          className="h-9 w-full rounded-md border border-gray-200 bg-transparent px-2 text-sm"
        >
          <option value="">Payment Method: All</option>
          {ACTUAL_PAYMENT_METHOD_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        {/* ⚙️ Activation Status */}
        {/* Uncomment if you want status filter visible */}
        {/* <StatusField
          options={statusOptions}
          value={filters['activation']}
          onChange={(value: string) => updateFilter('activation', value)}
          getOptionValue={(option) => option.value}
          displayValue={(selected: string) =>
            statusOptions.find((o) => o.value === selected)?.label ?? selected
          }
          {...(isMediumScreen && {
            placeholder: 'Activation',
            label: 'Activation',
            labelClassName: 'font-medium text-gray-700',
          })}
        /> */}

        {/* 🧹 Clear All (takes full width below grid) */}
        <div className="sm:col-span-2 mt-2">
          <Button
            size="sm"
            onClick={handleReset}
            className="h-9 w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium"
            variant="outline"
          >
            <PiTrashDuotone className="me-1.5 h-[17px] w-[17px]" />{' '}
            {t('shared_clear_filters', 'Clear Filters')}
          </Button>
        </div>
      </div>
    </div>
  );
}
