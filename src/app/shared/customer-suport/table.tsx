'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTable } from '@/hooks/use-table';
import { useColumn } from '@/hooks/use-column';
import ControlledTable from '@/components/controlled-table';
import { getColumns } from '@/app/shared/customer-suport/columns';
import { Text } from '@/components/ui/text';
import toast from 'react-hot-toast';
import { ActionIcon } from 'rizzui';
import { PiCaretDownBold, PiCaretUpBold } from 'react-icons/pi';
import { useDeleteCustomerSupport } from '@/framework/customer-suport';

const FilterElement = dynamic(() => import('@/app/shared/regions/filter-element'), { ssr: false });
const TableFooter = dynamic(() => import('@/app/shared/table-footer'), { ssr: false });

function CustomExpandIcon(props: any) {
  return (
    <ActionIcon
      size="sm"
      variant="outline"
      rounded="full"
      className="expand-row-icon mx-2"
      onClick={(e) => props.onExpand(props.record, e)}
    >
      {props.expanded ? <PiCaretUpBold className="h-3.5 w-3.5" /> : <PiCaretDownBold className="h-3.5 w-3.5" />}
    </ActionIcon>
  );
}

export default function CustomerSuportTable({ data = [], getSelectedColumns, getSelectedRowKeys, totalItems,type }: any) {
  const { mutate: deleteRegion } = useDeleteCustomerSupport();
  const searchParams = useSearchParams();
  const router = useRouter();
  const params = new URLSearchParams(searchParams);
  const [pageSize, setPageSize] = useState(Number(params.get('limit')) || 10);
  // === Table basics ===
  const filterState = { activation: params.get('activation') || '' };

  const {
    isLoading,
    isFiltered,
    tableData,
    currentPage,
    handlePaginate,
    filters: baseFilters,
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

  const columns = React.useMemo(
    () =>
      getColumns({
        data,
        type,
        sortConfig,
        checkedItems: selectedRowKeys,
        onHeaderCellClick: (value: string) => ({ onClick: () => handleSort(value) }),
        onDeleteItem: (id: string[]) => handleDelete(id),
        onChecked: handleRowSelect,
        handleSelectAll,
      }),
    [selectedRowKeys, sortConfig.key, sortConfig.direction, handleRowSelect, handleSelectAll]
  );

  const { visibleColumns, checkedColumns, setCheckedColumns } = useColumn(columns);

  const handleDelete = (ids: string[]) => {
    const data = ids.map((id) => Number(id));
    deleteRegion(
      { region_id: data },
      {
        onSuccess: () => toast.success(<Text>Customer Support deleted successfully</Text>),
      }
    );
  };

  useEffect(() => {
    getSelectedColumns(checkedColumns);
    getSelectedRowKeys(selectedRowKeys);
  }, [checkedColumns, selectedRowKeys]);

  return (
    <>
      {/* 🔹 Table */}
      <ControlledTable
        variant="modern"
        data={tableData}
        isLoading={isLoading}
        showLoadingText={true}
        // @ts-ignore
        columns={visibleColumns}
        expandable={{ expandIcon: CustomExpandIcon }}
        paginatorOptions={{
          pageSize: pageSize || 10,
          setPageSize,
          total: totalItems,
          current: currentPage,
          onChange: (page: number) => handlePaginate(page),
        }}
        filterOptions={{
          searchTerm,
          onSearchClear: () => handleSearch(''),
          onSearchChange: (event) => handleSearch(event.target.value),
          hasSearched: isFiltered,
          columns,
          checkedColumns,
          setCheckedColumns,
          filters: baseFilters,
        }}
        filterElement={
          <FilterElement
            isFiltered={isFiltered}
            filters={baseFilters}
            updateFilter={updateFilter}
            handleReset={handleReset}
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
        className="overflow-hidden rounded-md border border-gray-200 text-sm shadow-sm"
      />
    </>
  );
}
