'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useTable } from '@/hooks/use-table';
import { useColumn } from '@/hooks/use-column';
import ControlledTable from '@/components/controlled-table';
import { getColumns } from '@/app/shared/patients/columns';
import { Text } from '@/components/ui/text';
import toast from 'react-hot-toast';
import { useRouter, useSearchParams } from 'next/navigation';
import { ActionIcon } from 'rizzui';
import { PiCaretDownBold, PiCaretUpBold } from 'react-icons/pi';
import {
  PATIENTS_PAGE_SIZE,
  useDeletePatients,
} from '@/framework/patients';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { Button } from '@/components/ui/button';
import Spinner from '@/components/ui/spinner';
import BulkPersonalCouponsForm from '@/app/shared/reservations/bulk-personal-coupons-panel';
import {
  applyDateRangeToParams,
  buildClearedFiltersParams,
  getLast10DaysRange,
  shouldSkipDefaultDateRange,
} from '@/utils/default-date-range';

const FilterElement = dynamic(
  () => import('@/app/shared/patients/filter-element'),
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

export default function PationtsTable({
  data = [],
  getSelectedColumns,
  getSelectedRowKeys,
  totalItems,
  canPersonalCoupons = false,
  hasMore = false,
  isFetchingMore = false,
  onLoadMore,
}: {
  data: any[];
  getSelectedColumns: React.Dispatch<React.SetStateAction<any[]>>;
  getSelectedRowKeys: React.Dispatch<React.SetStateAction<any[]>>;
  totalItems: number;
  canPersonalCoupons?: boolean;
  hasMore?: boolean;
  isFetchingMore?: boolean;
  onLoadMore?: () => void;
}) {
  const { mutate: deletePatient } = useDeletePatients();
  const { openModal } = useModal();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [pageSize] = useState(
    Number(searchParams.get('limit')) || PATIENTS_PAGE_SIZE
  );
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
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
    if (!hasMore || !onLoadMore) return;
    const node = loadMoreRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingMore) {
          onLoadMore();
        }
      },
      { root: null, rootMargin: '240px', threshold: 0 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, isFetchingMore, onLoadMore, data.length]);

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
  };

  const onHeaderCellClick = (value: string) => ({
    onClick: () => {
      handleSort(value);
    },
  });

  const handleDelete = (ids: string[]) => {
    const payload = ids?.map((id) => Number(id));
    deletePatient(
      { region_id: payload },
      {
        onSuccess: () => {
          toast.success(<Text>Patient deleted successfully</Text>);
        },
      }
    );
  };

  const onDeleteItem = useCallback((id: string[]) => {
    handleDelete(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const {
    isLoading,
    isFiltered,
    tableData,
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

  const openPersonalCoupons = useCallback((row?: any) => {
    const selected = data.filter((item) =>
      selectedRowKeys.some((key) => String(key) === String(item?.id))
    );
    let clients = selected;
    if (selected.length > 1) {
      if (row && !selected.some((item) => String(item?.id) === String(row?.id))) {
        clients = [row, ...selected];
      }
    } else if (row) {
      clients = [row];
    }
    const key = `${Date.now()}-${clients.map((item) => item?.id).join('-')}`;
    openModal({
      view: <BulkPersonalCouponsForm key={key} clients={clients} />,
      customSize: '820px',
    });
  }, [data, openModal, selectedRowKeys]);

  const drawerFilterKeys = ['status', 'gender'] as const;

  const applyAllFilters = () => {
    const params = new URLSearchParams(searchParams.toString());

    Array.from(params.entries()).forEach(([key]) => {
      const [prefix] = key.split('_');
      if (columnFilters[prefix]) params.delete(key);
    });

    drawerFilterKeys.forEach((key) => params.delete(key));

    Object.entries(columnFilters).forEach(([key, val]) => {
      const { c1, c2, logic } = val;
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
        canPersonalCoupons,
        onPersonalCoupon: canPersonalCoupons ? openPersonalCoupons : undefined,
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
      canPersonalCoupons,
      openPersonalCoupons,
    ]
  );

  const { visibleColumns, checkedColumns, setCheckedColumns } = useColumn(columns);

  const clearAllFilters = () => {
    const currentLimit =
      searchParams.get('limit') || String(PATIENTS_PAGE_SIZE);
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
          Clear Filters
        </button>
        <button
          onClick={applyAllFilters}
          className="rounded-xl bg-[#143087] px-4 py-2 text-sm text-white transition hover:bg-[#0F2466]"
        >
          Apply Filters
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
          onExpand() {},
          onExpandedRowsChange() {},
          expandIcon: CustomExpandIcon,
        }}
        filterOptions={{
          searchTerm,
          onSearchClear: () => handleSearch(''),
          onSearchChange: (event) => handleSearch(event.target.value),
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
          >
            {canPersonalCoupons && selectedRowKeys.length > 1 ? (
              <Button size="sm" onClick={() => openPersonalCoupons()}>
                Personal coupons ({selectedRowKeys.length})
              </Button>
            ) : null}
          </TableFooter>
        }
        className="overflow-hidden rounded-md border border-gray-200 text-sm shadow-sm [&_.rc-table-placeholder_.rc-table-expanded-row-fixed>div]:h-60 [&_.rc-table-placeholder_.rc-table-expanded-row-fixed>div]:justify-center [&_.rc-table-row:last-child_td.rc-table-cell]:border-b-0 [&_thead.rc-table-thead]:border-t-0"
      />

      <div ref={loadMoreRef} className="flex min-h-10 items-center justify-center py-4">
        {isFetchingMore ? (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Spinner size="sm" />
            Loading more patients...
          </div>
        ) : hasMore ? (
          <Text className="text-sm text-gray-400">
            Showing {data.length} of {totalItems} — scroll for more
          </Text>
        ) : data.length > 0 ? (
          <Text className="text-sm text-gray-400">
            Showing all {data.length} patients
          </Text>
        ) : null}
      </div>
    </>
  );
}
