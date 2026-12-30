'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { PiPhoneCall } from 'react-icons/pi';
import TableLayout from '@/app/[locale]/(hydrogen)/tables/table-layout';
import Spinner from '@/components/ui/spinner';
import CustomerSuportTable from '@/app/shared/customer-suport/table';
import CustomerSupportHeaderActions from '@/app/shared/customer-suport/header-actions';
import CustomerLookupSearch from '@/app/shared/customer-lookup/customer-lookup-search';
import { useCustomerSupport } from '@/framework/customer-suport';
import { ensureDefaultDateParams } from '@/utils/default-date-range';
import { resolveCustomerSupportKanbanPermissions } from '@/app/shared/customer-suport/permissions';
import { usePermissions } from '@/context/PermissionsContext';
import CustomerLookup from '@/app/shared/customer-lookup';

type Props = {
  type: 'marketing' | 'operation';
  title: string;
  description?: string;
  breadcrumb: { name: string; href?: string }[];
};

/** Table view of customer supports, rendered on the same page as the kanban. */
export default function CustomerSupportTableView({
  type,
  title,
  description,
  breadcrumb,
}: Props) {
  const searchParams = useSearchParams();
  const { permissions } = usePermissions();
  const canView = resolveCustomerSupportKanbanPermissions(
    permissions,
    type
  ).view;

  const params = new URLSearchParams(searchParams.toString());
  params.delete('view');
  if (!params.get('page')) params.set('page', '1');
  params.set('limit', '10');
  params.set('type', type);
  ensureDefaultDateParams(params, { mode: 'monthToDate' });

  const { data, isLoading } = useCustomerSupport(params.toString());
  const [selectedColumns, setSelectedColumns] = useState<any[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<any[]>([]);

  return (
    <TableLayout
      title={title}
      description={description}
      icon={<PiPhoneCall />}
      breadcrumb={breadcrumb}
      data={{
        columns: selectedColumns
          .filter((column) => column !== 'checked' && column !== 'action')
          .map((column: String) =>
            column.replace(/\./g, '_').replace(/\s/g, '_')
          ),
        rows: selectedRowKeys,
      }}
      fileName={`customer-supports-${type}`}
      canExport={false}
      canImport={false}
      canCreate={false}
      header="User,Created At"
      wrapActions
      headerActions={<CustomerSupportHeaderActions type={type} />}
    >
      {canView ? <CustomerLookupSearch className="mb-5" /> : null}
      {!canView ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-600 shadow-sm">
          You do not have permission to view this page.
        </div>
      ) : isLoading ? (
        <div className="flex h-96 items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : (
        <>
        <CustomerLookup
          scope={type === 'operation' ? 'inbound' : 'outbound'}
          placeholder="Search lead by name or phone"
        />
        <CustomerSuportTable
          data={data?.data}
          type={type}
          getSelectedColumns={setSelectedColumns}
          getSelectedRowKeys={setSelectedRowKeys}
          totalItems={data?.meta?.total}
        />
        </>
      )}
    </TableLayout>
  );
}
