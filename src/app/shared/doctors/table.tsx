'use client';

import React, { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useTable } from '@/hooks/use-table';
import { useColumn } from '@/hooks/use-column';
import ControlledTable from '@/components/controlled-table';
import { getColumns } from '@/app/shared/doctors/columns';
import { Text } from '@/components/ui/text';
import toast from 'react-hot-toast';
import { useRouter, useSearchParams } from 'next/navigation';
import { ActionIcon } from 'rizzui';
import { PiCaretDownBold, PiCaretUpBold } from 'react-icons/pi';
import { useTranslation } from 'react-i18next';
import { isActiveDoctor, useDeleteDoctors, useUpdateDoctors } from '@/framework/doctors';
import {
  applyDateRangeToParams,
  buildClearedFiltersParams,
  getLast10DaysRange,
  shouldSkipDefaultDateRange,
} from '@/utils/default-date-range';

const FilterElement = dynamic(
  () => import('@/app/shared/doctors/filter-element'),
  { ssr: false }
);

const TableFooter = dynamic(() => import('@/app/shared/table-footer'), {
  ssr: false,
});

function CustomExpandIcon(props: any) {
  return (
    <ActionIcon
      size="sm"
      variant="outline"
      rounded="full"
      className="expand-row-icon mx-2"
      onClick={(e) => {
        props.onExpand(props.record, e);
      }}
    >
      {props.expanded ? (
        <PiCaretUpBold className="h-3.5 w-3.5" />
      ) : (
        <PiCaretDownBold className="h-3.5 w-3.5" />
      )}
    </ActionIcon>
  );
}

export default function DoctorsTable({
  data = [],
  getSelectedColumns,
  getSelectedRowKeys,
  totalItems,
}: {
  data: any[];
  getSelectedColumns: React.Dispatch<React.SetStateAction<any[]>>;
  getSelectedRowKeys: React.Dispatch<React.SetStateAction<any[]>>;
  totalItems: number;
}) {
  const { t } = useTranslation('common');
  const { mutate: deleteDoctor } = useDeleteDoctors();
  const { mutate: updateDoctor, isPending: isUpdatingDoctor } = useUpdateDoctors();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [pageSize, setPageSize] = useState(Number(searchParams.get('limit')) || 10);
  const [togglingDoctorId, setTogglingDoctorId] = useState<number | null>(null);
  const [columnFilters, setColumnFilters] = useState<Record<string, any>>({});
  const defaultDates = getLast10DaysRange();
  const skipDateDefault = shouldSkipDefaultDateRange(searchParams);
  const [dateFilters, setDateFilters] = useState<{ date_from?: string; date_to?: string }>({
    date_from:
      searchParams.get('date_from') ||
      (!skipDateDefault ? defaultDates.from : undefined),
    date_to:
      searchParams.get('date_to') ||
      (!skipDateDefault ? defaultDates.to : undefined),
  });

  useEffect(() => {
    const from = searchParams.get('date_from');
    const to = searchParams.get('date_to');
    if (from || to) {
      setDateFilters({
        date_from: from || undefined,
        date_to: to || undefined,
      });
      return;
    }
    if (!shouldSkipDefaultDateRange(searchParams)) {
      const range = getLast10DaysRange();
      setDateFilters({ date_from: range.from, date_to: range.to });
    } else {
      setDateFilters({ date_from: undefined, date_to: undefined });
    }
  }, [searchParams]);

  const handleFilterChange = (key: string, value: any) =>
    setColumnFilters((prev) => ({ ...prev, [key]: value }));

  const handleDateChange = (dates: { date_from?: string; date_to?: string }) => {
    setDateFilters(dates);
  };

  const clearDateFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    applyDateRangeToParams(params, {});
    params.set('page', '1');
    setDateFilters({ date_from: undefined, date_to: undefined });
    router.push(`?${params.toString()}`);
  };

  const filterState = {
    status: searchParams.get('status') || '',
    gender: searchParams.get('gender') || '',
    doctor_role: searchParams.get('doctor_role') || '',
    employment_type: searchParams.get('employment_type') || '',
  };

  const onHeaderCellClick = (value: string) => ({
    onClick: () => {
      handleSort(value);
    },
  });

  const handleDelete = (ids: string[]) => {
    const payload = ids?.map((id) => Number(id));
    deleteDoctor(
      { doctor_id: payload },
      {
        onSuccess: () => {
          toast.success(<Text>Doctor deleted successfully</Text>);
        },
      }
    );
  };

  const onDeleteItem = useCallback((id: string[]) => {
    handleDelete(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleStatus = useCallback(
    (row: any) => {
      if (!row?.id || isUpdatingDoctor) return;

      // Backend requires employment_type on every update; legacy doctors have none yet
      if (!row.employment_type) {
        toast.error(
          'Set the doctor\'s employment type first (Edit doctor) before changing status'
        );
        return;
      }

      const nextStatus = !isActiveDoctor(row);
      setTogglingDoctorId(row.id);

      updateDoctor(
        {
          doctor_id: row.id,
          status: nextStatus,
          employment_type: row.employment_type,
          part_time_session_price: row.part_time_session_price ?? null,
        },
        {
          onSettled: () => setTogglingDoctorId(null),
        }
      );
    },
    [isUpdatingDoctor, updateDoctor]
  );

  const {
    isLoading,
    isFiltered,
    tableData,
    currentPage,
    handlePaginate,
    filters,
    updateFilter,
    searchTerm,
    handleSearch,
    sortConfig,
    handleSort,
    selectedRowKeys,
    setSelectedRowKeys,
    handleRowSelect,
    handleSelectAll,
    handleReset,
  } = useTable(data, pageSize, filterState);

  const drawerFilterKeys = ['status', 'gender', 'doctor_role', 'employment_type'] as const;

  const applyAllFilters = () => {
    const params = new URLSearchParams(searchParams.toString());

    Array.from(params.entries()).forEach(([key]) => {
      const [prefix] = key.split('_');
      if (columnFilters[prefix]) params.delete(key);
    });

    drawerFilterKeys.forEach((key) => params.delete(key));

    Object.entries(columnFilters).forEach(([key, val]) => {
      const { c1, c2, logic } = val;

      // Doctor status is active/inactive — API expects `status=active|inactive`,
      // not kanban-style `status_equal=...` / lead statuses.
      if (key === 'status') {
        const resolveStatus = (op?: string, value?: string) => {
          if (!value) return;
          if (op === 'equal') params.set('status', value);
          if (op === 'not_equal') {
            params.set('status', value === 'active' ? 'inactive' : 'active');
          }
        };
        resolveStatus(c1?.op, c1?.value);
        if (!c1?.value) resolveStatus(c2?.op, c2?.value);
        return;
      }

      if (c1.value) params.set(`${key}_${c1.op}`, c1.value);
      if (c2.value)
        params.set(`${key}_${c2.op}_${logic === 'or' ? 'or' : 'and'}`, c2.value);
    });

    drawerFilterKeys.forEach((key) => {
      const value = filters[key];
      if (value) params.set(key, String(value));
    });

    applyDateRangeToParams(params, dateFilters);

    params.set('page', '1');
    router.push(`?${params.toString()}`);
  };

  const columns = React.useMemo(
    () =>
      getColumns({
        data,
        sortConfig,
        checkedItems: selectedRowKeys,
        onHeaderCellClick,
        onDeleteItem,
        onChecked: handleRowSelect,
        handleSelectAll,
        onFilterChange: handleFilterChange,
        onToggleStatus: handleToggleStatus,
        togglingDoctorId,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      selectedRowKeys,
      onHeaderCellClick,
      sortConfig.key,
      sortConfig.direction,
      onDeleteItem,
      handleRowSelect,
      handleSelectAll,
      handleToggleStatus,
      togglingDoctorId,
    ]
  );

  const { visibleColumns, checkedColumns, setCheckedColumns } = useColumn(columns);

  const clearAllFilters = () => {
    const currentLimit = searchParams.get('limit') || '10';
    const params = buildClearedFiltersParams({
      limit: currentLimit,
    });

    setColumnFilters({});
    setDateFilters({ date_from: undefined, date_to: undefined });
    handleReset();
    handleSearch('');
    router.push(`?${params.toString()}`);
  };

  useEffect(() => {
    getSelectedColumns(checkedColumns);
    getSelectedRowKeys(selectedRowKeys);
  }, [checkedColumns, selectedRowKeys]);

  return (
    <>
      <div className="mb-3 flex justify-end gap-3">
        <button
          onClick={clearAllFilters}
          className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 transition hover:bg-gray-100"
        >
          {t('shared_clear_filters')}
        </button>
        <button
          onClick={applyAllFilters}
          className="rounded-xl bg-[#143087] px-4 py-2 text-sm text-white transition hover:bg-[#0F2466]"
        >
          {t('shared_apply_filters')}
        </button>
      </div>

      <ControlledTable
        variant="modern"
        data={tableData}
        isLoading={isLoading}
        showLoadingText={true}
        // @ts-ignore
        columns={visibleColumns}
        expandable={{
          onExpand(expanded, record) {},
          onExpandedRowsChange(expandedKeys) {},
          expandIcon: CustomExpandIcon,
        }}
        paginatorOptions={{
          pageSize: pageSize || 10,
          setPageSize,
          total: totalItems,
          current: currentPage,
          onChange: (page: number) => handlePaginate(page),
        }}
        filterOptions={{
          searchTerm,
          onSearchClear: () => {
            handleSearch('');
          },
          onSearchChange: (event) => {
            handleSearch(event.target.value);
          },
          hasSearched: isFiltered,
          columns,
          checkedColumns,
          setCheckedColumns,
          filters: {
            ...filters,
            date_from: dateFilters.date_from || '',
            date_to: dateFilters.date_to || '',
          },
        }}
        filterElement={
          <FilterElement
            isFiltered={isFiltered}
            filters={filters}
            updateFilter={updateFilter}
            handleReset={handleReset}
            onDateChange={handleDateChange}
            onClearDates={clearDateFilters}
            currentDates={dateFilters}
          />
        }
        tableFooter={
          <TableFooter
            checkedItems={selectedRowKeys}
            handleDelete={(ids: string[]) => {
              setSelectedRowKeys([]);
              handleDelete(ids);
            }}
          />
        }
        className="overflow-hidden rounded-md border border-gray-200 text-sm shadow-sm [&_.rc-table-placeholder_.rc-table-expanded-row-fixed>div]:h-60 [&_.rc-table-placeholder_.rc-table-expanded-row-fixed>div]:justify-center [&_.rc-table-row:last-child_td.rc-table-cell]:border-b-0 [&_thead.rc-table-thead]:border-t-0"
      />
    </>
  );
}
