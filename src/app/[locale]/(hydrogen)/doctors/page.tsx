'use client';
import { PiUserCircle } from 'react-icons/pi';
import TableLayout from '@/app/[locale]/(hydrogen)/tables/table-layout';
import Spinner from '@/components/ui/spinner';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import DoctorsTable from '@/app/shared/doctors/table';
import DoctorStatistics from '@/app/shared/doctors/doctor-statistics';
import { useDoctors } from '@/framework/doctors';
import CreateOrUpdateDoctors from '@/app/shared/doctors/doctors-form';
import DoctorsBulkPrice from '@/app/shared/doctors/doctors-bulk-price';
import CreateButton from '@/app/shared/create-button';
import { PiCurrencyCircleDollarBold } from 'react-icons/pi';
import { usePermissions } from '@/context/PermissionsContext';
import { resolveExportAccess } from '@/app/shared/export-permissions';
import { useEnsureDefaultDateRange } from '@/hooks/use-ensure-default-date-range';
import { ensureDefaultDateParams } from '@/utils/default-date-range';
import { useTranslation } from 'react-i18next';

export default function DoctorsTablePage() {
  const { t } = useTranslation('pages');
  const searchParams = useSearchParams();
  const pageHeader = {
    title: t('doctors_title'),
    breadcrumb: [
      { href: '/', name: t('home') },
      { name: t('doctors_title') },
    ],
  };
  const { permissions } = usePermissions();
  const exportAccess = resolveExportAccess(permissions, 'doctors');
  useEnsureDefaultDateRange({ mode: 'last10Days' });

  const queryParams = new URLSearchParams();
  searchParams.forEach((value, key) => {
    queryParams.set(key, value);
  });
  if (!queryParams.get('page')) queryParams.set('page', '1');
  if (!queryParams.get('limit')) queryParams.set('limit', '10');
  queryParams.set('include_statistics', 'true');
  ensureDefaultDateParams(queryParams, { mode: 'last10Days' });

  const { data, isLoading } = useDoctors(queryParams.toString());
  const [selectedColumns, setSelectedColumns] = useState<any[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<any[]>([]);

  return (
    <TableLayout
      title={pageHeader.title}
      description={t('doctors_description')}
      icon={<PiUserCircle />}
      breadcrumb={pageHeader.breadcrumb}
      data={{
        columns: selectedColumns
          .filter((column) => column !== 'checked' && column !== 'action')
          .map((column: String) =>
            column.replace(/\./g, '_').replace(/\s/g, '_')
          ),
        rows: selectedRowKeys,
      }}
      fileName="doctors"
      canExport={exportAccess.canExport}
      exportHint={exportAccess.hint}
      header="Doctor,Created At"
      createName={t('doctors_create')}
      createElementButton={<CreateOrUpdateDoctors />}
      customSize="960px"
      headerActions={
        <CreateButton
          label={t('doctors_bulk_price')}
          icon={<PiCurrencyCircleDollarBold className="me-1.5 h-[17px] w-[17px]" />}
          view={<DoctorsBulkPrice />}
          variant="outline"
          className="mt-0 w-full text-xs capitalize @lg:w-auto sm:text-sm lg:mt-0"
          disabled={isLoading}
          customSize="600px"
        />
      }
    >
      {isLoading ? (
        <div className="m-auto">
          <Spinner size="lg" />
        </div>
      ) : (
        <>
          <DoctorStatistics statistics={data?.statistics} className="mb-6" />
          <DoctorsTable
            data={data?.data}
            getSelectedColumns={setSelectedColumns}
            getSelectedRowKeys={setSelectedRowKeys}
            totalItems={data?.meta?.total}
          />
        </>
      )}
    </TableLayout>
  );
}
