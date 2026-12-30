'use client';
import React, { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useTable } from '@/hooks/use-table';
import { useColumn } from '@/hooks/use-column';
import ControlledTable from '@/components/controlled-table';
import { getColumns } from '@/app/shared/reservations/columns';
import { Text } from '@/components/ui/text';
import toast from 'react-hot-toast';
import { useRouter, useSearchParams } from 'next/navigation';
import { ActionIcon } from 'rizzui';
import { PiCaretDownBold, PiCaretUpBold } from 'react-icons/pi';
import { useTranslation } from 'react-i18next';
import { useDeleteReservation } from '@/framework/reservations';
import { useServices } from '@/framework/services';
import { useCategories } from '@/framework/categories';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { Button } from '@/components/ui/button';
import BulkPersonalCouponsForm from '@/app/shared/reservations/bulk-personal-coupons-panel';
import { asRecordList, catalogNameMap } from '@/app/shared/reservations/reservation-relations';
import {
  applyDateRangeToParams,
  buildClearedFiltersParams,
  getMonthToDateRange,
  shouldSkipDefaultDateRange,
} from '@/utils/default-date-range';

const FilterElement = dynamic(
  () => import('@/app/shared/reservations/filter-element'),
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

export default function ReservationsTable({ 
  data = [], 
  getSelectedColumns, 
  getSelectedRowKeys, 
  totalItems,
  canView = true,
  canEdit = false,
  canDelete = false,
  canInviteDoctors = false,
  canSendPaymentWhatsapp = false,
  canSendInvoiceWhatsapp = false,
  canPersonalCoupons = false,
}: { 
  data: any[], 
  getSelectedColumns: React.Dispatch<React.SetStateAction<any[]>>, 
  getSelectedRowKeys: React.Dispatch<React.SetStateAction<any[]>>, 
  totalItems: number,
  canView?: boolean,
  canEdit?: boolean,
  canDelete?: boolean,
  canInviteDoctors?: boolean,
  canSendPaymentWhatsapp?: boolean,
  canSendInvoiceWhatsapp?: boolean,
  canPersonalCoupons?: boolean,
}) {
  const { t } = useTranslation('common');
  const { t: couponsT } = useTranslation('personal-coupons');
  const { mutate: deleteReservation } = useDeleteReservation();
  const { openModal } = useModal();
  const { data: servicesCatalog } = useServices('limit=1000');
  const { data: categoriesCatalog } = useCategories('limit=1000');
  const serviceNames = React.useMemo(
    () => catalogNameMap(asRecordList(servicesCatalog?.data ?? servicesCatalog)),
    [servicesCatalog]
  );
  const categoryNames = React.useMemo(
    () => catalogNameMap(asRecordList(categoriesCatalog?.data ?? categoriesCatalog)),
    [categoriesCatalog]
  );
  const searchParams = useSearchParams();
  const router = useRouter();
  const [pageSize, setPageSize] = useState(Number(searchParams.get('limit')) || 10);
  const [columnFilters, setColumnFilters] = useState<Record<string, any>>({});
  const defaultDates = getMonthToDateRange();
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
      const range = getMonthToDateRange();
      setDateFilters({ date_from: range.from, date_to: range.to });
    } else {
      setDateFilters({ date_from: undefined, date_to: undefined });
    }
  }, [searchParams]);

  const handleFilterChange = (key: string, value: any) => setColumnFilters((prev) => ({ ...prev, [key]: value }));

  const handleDateChange = (dates: { date_from?: string; date_to?: string }) => {
    setDateFilters(dates);
  };

  /** Clear dates immediately in the URL so defaults are not re-injected. */
  const clearDateFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    applyDateRangeToParams(params, {});
    params.set('page', '1');
    setDateFilters({ date_from: undefined, date_to: undefined });
    router.push(`?${params.toString()}`);
  };

  const applyAllFilters = () => {
    const params = new URLSearchParams(searchParams.toString());

    // clear old filters
    Array.from(params.entries()).forEach(([key]) => {
      const [prefix] = key.split('_');
      if (columnFilters[prefix]) params.delete(key);
    });

    // build clean query params
    Object.entries(columnFilters).forEach(([key, val]) => {
      const { c1, c2, logic } = val;
      if (c1.value) params.set(`${key}_${c1.op}`, c1.value);
      if (c2.value)
        params.set(`${key}_${c2.op}_${logic === 'or' ? 'or' : 'and'}`, c2.value);
    });

    applyDateRangeToParams(params, dateFilters);

    params.set('page', '1');
    router.push(`?${params.toString()}`);
  };

  const filterState = {
    status: searchParams.get("status") || '',
    client: searchParams.get("client") || '',
    service: searchParams.get("service") || '',
    city: searchParams.get("city") || '',
    state: searchParams.get("state") || '',
  };

  const onHeaderCellClick = (value: string) => ({
    onClick: () => {
      handleSort(value);
    },
  });

  const handleDelete = (ids: string[]) => {
    const data = ids?.map(id => Number(id));
    deleteReservation({reservation_id: data}, {
      onSuccess: () => {
        toast.success(
          <Text>
            Reservation deleted successfully
          </Text>
        );
      }
    });
  }

  const onDeleteItem = useCallback((id: string[]) => {
    handleDelete(id);
  }, []);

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

  const openPersonalCoupons = useCallback((row?: any) => {
    const selected = data.filter((item) =>
      selectedRowKeys.some((key) => String(key) === String(item?.id))
    );
    let reservations = selected;
    if (selected.length > 1) {
      if (row && !selected.some((item) => String(item?.id) === String(row?.id))) {
        reservations = [row, ...selected];
      }
    } else if (row) {
      reservations = [row];
    }
    const key = `${Date.now()}-${reservations.map((item) => item?.id).join('-')}`;
    openModal({
      view: <BulkPersonalCouponsForm key={key} reservations={reservations} />,
      customSize: '820px',
    });
  }, [data, openModal, selectedRowKeys]);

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
        canView,
        canEdit,
        canDelete,
        canInviteDoctors,
        canSendPaymentWhatsapp,
        canSendInvoiceWhatsapp,
        canPersonalCoupons,
        onPersonalCoupon: canPersonalCoupons ? openPersonalCoupons : undefined,
        serviceNames,
        categoryNames,
      }),
    [selectedRowKeys, onHeaderCellClick, sortConfig.key, sortConfig.direction, onDeleteItem, handleRowSelect, handleSelectAll, canView, canEdit, canDelete, canInviteDoctors, canSendPaymentWhatsapp, canSendInvoiceWhatsapp, canPersonalCoupons, openPersonalCoupons, serviceNames, categoryNames]
  );

  const { visibleColumns, checkedColumns, setCheckedColumns } = useColumn(columns);
  
  // Clear all filters including dates (all-time)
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
      {/* 🔹 Filter control buttons */}
      <div className="flex justify-end gap-3 mb-3">
        <button
          onClick={clearAllFilters}
          className="px-4 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-100 transition"
        >
          {t('shared_clear_filters')}
        </button>
        <button
          onClick={applyAllFilters}
          className="px-4 py-2 text-sm rounded-xl bg-[#143087] text-white hover:bg-[#0F2466] transition"
        >
          {t('shared_apply_filters')}
        </button>
      </div>

      {/* 🔹 Table */}
      <ControlledTable
        variant="modern"
        data={tableData}
        isLoading={isLoading}
        showLoadingText={true}
        columns={visibleColumns}
        expandable={{
          onExpand(expanded, record) {},
          onExpandedRowsChange(expandedKeys) {},
          expandIcon: CustomExpandIcon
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
          }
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
          canDelete ? (
            <TableFooter
              checkedItems={selectedRowKeys}
              handleDelete={(ids: string[]) => {
                setSelectedRowKeys([]);
                handleDelete(ids);
              }}
            >
              {canPersonalCoupons && selectedRowKeys.length > 1 ? (
                <Button size="sm" onClick={() => openPersonalCoupons()}>
                  {couponsT('pc_bulk_button', { total: selectedRowKeys.length })}
                </Button>
              ) : null}
            </TableFooter>
          ) : canPersonalCoupons && selectedRowKeys.length > 1 ? (
            <div className="sticky bottom-0 left-0 z-10 mt-2.5 flex w-full items-center justify-end rounded-md border border-gray-300 bg-gray-0 px-5 py-3.5 shadow-sm">
              <Button size="sm" onClick={() => openPersonalCoupons()}>
                {couponsT('pc_bulk_button', { total: selectedRowKeys.length })}
              </Button>
            </div>
          ) : undefined
        }
        className="overflow-hidden rounded-md border border-gray-200 text-sm shadow-sm [&_.rc-table-placeholder_.rc-table-expanded-row-fixed>div]:h-60 [&_.rc-table-placeholder_.rc-table-expanded-row-fixed>div]:justify-center [&_.rc-table-row:last-child_td.rc-table-cell]:border-b-0 [&_thead.rc-table-thead]:border-t-0"
      />
    </>
  );
}