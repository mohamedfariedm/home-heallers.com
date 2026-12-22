'use client';

import React, { useState, useEffect } from 'react';
import { PiTrashDuotone } from 'react-icons/pi';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import StatusField from '@/components/controlled-table/status-field';
import { Text } from '@/components/ui/text';
import { useMedia } from '@/hooks/use-media';
import { useTranslation } from 'react-i18next';

const statusOptions = [
  { value: 'active', name: 'active', label: 'Active' },
  { value: 'inactive', name: 'inactive', label: 'Inactive' },
];

const genderOptions = [
  { value: 'male', name: 'male', label: 'Male' },
  { value: 'female', name: 'female', label: 'Female' },
];

const doctorRoleOptions = [
  { value: 'Consultant', name: 'Consultant', label: 'Consultant' },
  { value: 'Specialist', name: 'Specialist', label: 'Specialist' },
  { value: 'Resident', name: 'Resident', label: 'Resident' },
  { value: 'Intern', name: 'Intern', label: 'Intern' },
];

const employmentTypeFilterOptions = [
  { value: 'full_time', name: 'full_time', label: 'Full time' },
  { value: 'part_time', name: 'part_time', label: 'Part time' },
];

type FilterElementProps = {
  isFiltered: boolean;
  filters: { [key: string]: any };
  updateFilter: (columnId: string, filterValue: string | any[]) => void;
  handleReset: () => void;
  onDateChange?: (dates: { date_from?: string; date_to?: string }) => void;
  onClearDates?: () => void;
  currentDates?: { date_from?: string; date_to?: string };
};

export default function FilterElement({
  filters,
  updateFilter,
  handleReset,
  onDateChange,
  onClearDates,
  currentDates,
}: FilterElementProps) {
  const { t } = useTranslation();
  const isMediumScreen = useMedia('(max-width: 1860px)', false);
  const [dateFrom, setDateFrom] = useState(currentDates?.date_from || '');
  const [dateTo, setDateTo] = useState(currentDates?.date_to || '');

  useEffect(() => {
    setDateFrom(currentDates?.date_from || '');
    setDateTo(currentDates?.date_to || '');
  }, [currentDates?.date_from, currentDates?.date_to]);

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
    onDateChange?.({ date_from: undefined, date_to: undefined });
    if (onClearDates) {
      onClearDates();
      return;
    }
    handleReset();
  };

  const fieldProps = isMediumScreen
    ? {
        labelClassName: 'font-medium text-gray-700',
      }
    : {};

  return (
    <>
      <StatusField
        options={statusOptions}
        value={filters['status']}
        onChange={(value: string) => updateFilter('status', value)}
        getOptionValue={(option) => option.value}
        displayValue={(selected: string) =>
          statusOptions.find((option) => option.value === selected)?.label ?? selected
        }
        placeholder={t('shared_select_status', 'Select status')}
        label={t('shared_status', 'Status')}
        labelClassName="font-medium text-gray-700"
      />

      <StatusField
        options={genderOptions}
        value={filters['gender']}
        onChange={(value: string) => updateFilter('gender', value)}
        getOptionValue={(option) => option.value}
        displayValue={(selected: string) =>
          genderOptions.find((option) => option.value === selected)?.label ?? selected
        }
        {...(isMediumScreen && {
          placeholder: 'Gender',
          label: 'Gender',
          ...fieldProps,
        })}
      />

      <StatusField
        options={doctorRoleOptions}
        value={filters['doctor_role']}
        onChange={(value: string) => updateFilter('doctor_role', value)}
        getOptionValue={(option) => option.value}
        displayValue={(selected: string) =>
          doctorRoleOptions.find((option) => option.value === selected)?.label ?? selected
        }
        {...(isMediumScreen && {
          placeholder: 'Doctor Role',
          label: 'Doctor Role',
          ...fieldProps,
        })}
      />

      <StatusField
        options={employmentTypeFilterOptions}
        value={filters['employment_type']}
        onChange={(value: string) => updateFilter('employment_type', value)}
        getOptionValue={(option) => option.value}
        displayValue={(selected: string) =>
          employmentTypeFilterOptions.find((option) => option.value === selected)?.label ?? selected
        }
        {...(isMediumScreen && {
          placeholder: 'Employment Type',
          label: 'Employment Type',
          ...fieldProps,
        })}
      />

      <div className="flex items-center gap-2">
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
      </div>

      {(dateFrom || dateTo || filters['status'] || filters['gender'] || filters['doctor_role'] || filters['employment_type']) && (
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
