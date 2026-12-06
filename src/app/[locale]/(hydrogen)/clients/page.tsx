'use client';
import { PiCircleDashedBold } from 'react-icons/pi';
import TableLayout from '@/app/[locale]/(hydrogen)/tables/table-layout';
import Spinner from '@/components/ui/spinner';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import PationtsTable from '@/app/shared/patients/table';
import ClientStatistics from '@/app/shared/patients/client-statistics';
import {
  PATIENTS_PAGE_SIZE,
  useInfinitePatients,
} from '@/framework/patients';
import CreateOrUpdatePationts from '@/app/shared/patients/pationts-form';
import { usePermissions } from '@/context/PermissionsContext';
import { resolveExportAccess } from '@/app/shared/export-permissions';
import { useEnsureDefaultDateRange } from '@/hooks/use-ensure-default-date-range';
import { ensureDefaultDateParams } from '@/utils/default-date-range';
// export const metadata = {
//   ...metaObject('Enhanced Table'),
// };

const pageHeader = {
  title: 'Patients',
  breadcrumb: [
    {
      href: '/',
      name: 'Home',
    },
    {
      name: 'Patients',
    },
  ],
};

export default function PatientsTablePage() {
  const searchParams = useSearchParams();
  const { permissions } = usePermissions();
  const canManageCoupons = permissions.includes('coupons');
  const exportAccess = resolveExportAccess(permissions, 'clients');
  useEnsureDefaultDateRange({ mode: 'last10Days' });

  const queryParams = new URLSearchParams();
  searchParams.forEach((value, key) => {
    if (key === 'page') return;
    queryParams.set(key, value);
  });
  if (!queryParams.get('limit')) {
    queryParams.set('limit', String(PATIENTS_PAGE_SIZE));
  }
  ensureDefaultDateParams(queryParams, { mode: 'last10Days' });

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfinitePatients(queryParams.toString());

  const patients = useMemo(
    () => data?.pages?.flatMap((page) => page?.data ?? []) ?? [],
    [data]
  );
  const statistics = data?.pages?.[0]?.statistics;
  const totalItems = data?.pages?.[0]?.meta?.total ?? patients.length;

  const [selectedColumns, setSelectedColumns] = useState<any[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<any[]>([]);
  return (
    <TableLayout
      title={pageHeader.title}
      description="Manage patient profiles and records"
      icon={<PiCircleDashedBold />}
      breadcrumb={pageHeader.breadcrumb}
      data={{
        columns: selectedColumns
          .filter((column) => column !== 'checked' && column !== 'action')
          .map((column: String) =>
            column.replace(/\./g, '_').replace(/\s/g, '_')
          ),
        rows: selectedRowKeys,
      }}
      fileName="clients"
      canExport={exportAccess.canExport}
      exportHint={exportAccess.hint}
      header="User,Created At"
      createName="Create Patients"
      createElementButton={<CreateOrUpdatePationts />}
      customSize="960px"
    >
      {isLoading ? (
        <div className="m-auto">
          <Spinner size="lg" />
        </div>
      ) : (
        <>
          <ClientStatistics statistics={statistics} className="mb-6" />
          <PationtsTable
            data={patients}
            getSelectedColumns={setSelectedColumns}
            getSelectedRowKeys={setSelectedRowKeys}
            totalItems={totalItems}
            canPersonalCoupons={canManageCoupons}
            hasMore={Boolean(hasNextPage)}
            isFetchingMore={isFetchingNextPage}
            onLoadMore={() => {
              if (hasNextPage && !isFetchingNextPage) {
                fetchNextPage();
              }
            }}
          />
        </>
      )}
    </TableLayout>
  );
}
