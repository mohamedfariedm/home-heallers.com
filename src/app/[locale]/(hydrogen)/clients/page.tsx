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
import { ALL_DATES_PARAM } from '@/utils/default-date-range';
import { useTranslation } from 'react-i18next';
import CustomerLookup from '@/app/shared/customer-lookup';

export default function PatientsTablePage() {
  const { t } = useTranslation('pages');
  const searchParams = useSearchParams();
  const pageHeader = {
    title: t('patients_title'),
    breadcrumb: [
      { href: '/', name: t('home') },
      { name: t('patients_title') },
    ],
  };
  const { permissions } = usePermissions();
  const canManageCoupons = permissions.includes('coupons');
  const exportAccess = resolveExportAccess(permissions, 'clients');

  // No default date range: the dates filter the list by registration date,
  // so a default would hide every older patient.
  const queryParams = new URLSearchParams();
  searchParams.forEach((value, key) => {
    // all_dates is a UI marker: the API would read it as a client column.
    if (key === 'page' || key === ALL_DATES_PARAM) return;
    queryParams.set(key, value);
  });
  if (!queryParams.get('limit')) {
    queryParams.set('limit', String(PATIENTS_PAGE_SIZE));
  }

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
      description={t('patients_description')}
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
      createName={t('patients_create')}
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
          <CustomerLookup scope="patients" placeholder="Search patient by name or phone" />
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
