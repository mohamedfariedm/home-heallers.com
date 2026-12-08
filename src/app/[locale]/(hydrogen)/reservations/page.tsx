'use client';
import { PiGlobe } from 'react-icons/pi';
import TableLayout from '@/app/[locale]/(hydrogen)/tables/table-layout';
import Spinner from '@/components/ui/spinner';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import ReservationsTable from '@/app/shared/reservations/table';
import { useReservations } from '@/framework/reservations';
import CreateReservationEntry from '@/app/shared/reservations/create-reservation-entry';
import ReservationStatistics from '@/app/shared/reservations/reservation-statistics';
import { usePermissions } from '@/context/PermissionsContext';
import { resolveReservationsPermissions } from '@/app/shared/reservations/permissions';
import { resolveExportAccess } from '@/app/shared/export-permissions';
import { useEnsureDefaultDateRange } from '@/hooks/use-ensure-default-date-range';
import { ensureDefaultDateParams } from '@/utils/default-date-range';
import AutoCancelledExportButton from '@/app/shared/reservations/auto-cancelled-export-button';
import { adminSecondaryButtonClass } from '@/components/ui/admin-page-shell';
import cn from '@/utils/class-names';

const pageHeader = {
  title: 'Reservations',
  breadcrumb: [
    {
      href: '/',
      name: 'Home',
    },
    {
      name: 'Reservations',
    },
  ],
};

export default function ReservationsTablePage() {
  const searchParams = useSearchParams();
  const { permissions } = usePermissions();
  const reservationPermissions = resolveReservationsPermissions(permissions);
  const exportAccess = resolveExportAccess(permissions, 'reservations');

  useEnsureDefaultDateRange({ mode: 'monthToDate' });
  
  // Build query string from search params
  const queryParams = new URLSearchParams();
  searchParams.forEach((value, key) => {
    queryParams.set(key, value);
  });
  if (!queryParams.get('page')) queryParams.set('page', '1');
  if (!queryParams.get('limit')) queryParams.set('limit', '10');
  queryParams.set('include_statistics', 'true');
  ensureDefaultDateParams(queryParams, { mode: 'monthToDate' });
  
  const { data, isLoading } = useReservations(queryParams.toString());
  const [selectedColumns, setSelectedColumns] = useState<any[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<any[]>([]);

  return (
    <>
      {!reservationPermissions.view ? (
        <div className="rounded-md border border-gray-200 bg-white p-6 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
          You do not have permission to view this page.
        </div>
      ) : (
      <TableLayout
        title={pageHeader.title}
        description="View and manage all reservations"
        icon={<PiGlobe />}
        breadcrumb={pageHeader.breadcrumb}
        data={{
          columns: selectedColumns
            .filter((column) => column !== 'checked' && column !== 'action')
            .map((column: String) =>
              column.replace(/\./g, '_').replace(/\s/g, '_')
            ),
          rows: selectedRowKeys,
        }}
        fileName="reservations"
        header="Client,Created At"
        createName={reservationPermissions.create ? 'Create Reservation' : undefined}
        createElementButton={
          reservationPermissions.create ? <CreateReservationEntry /> : undefined
        }
        customSize="960px"
        importButton={reservationPermissions.import ? 'reservations/import' : undefined}
        canCreate={reservationPermissions.create}
        canImport={reservationPermissions.import}
        canExport={reservationPermissions.export}
        exportHint={exportAccess.hint}
        headerActions={
          reservationPermissions.export ? (
            <AutoCancelledExportButton
              className={cn(adminSecondaryButtonClass, 'text-xs sm:text-sm')}
            />
          ) : null
        }
      >


        {isLoading ? (
          <div className="m-auto">
            <Spinner size="lg" />
          </div>
        ) : (
          <>
            {/* Reservation Statistics */}
            <ReservationStatistics 
              statistics={data?.statistics} 
              className="mb-6"
            />
            
            {/* Reservations Table */}
            <ReservationsTable
              data={data?.data}
              getSelectedColumns={setSelectedColumns}
              getSelectedRowKeys={setSelectedRowKeys}
              totalItems={data?.meta?.total}
              canView={reservationPermissions.view}
              canEdit={reservationPermissions.edit}
              canDelete={reservationPermissions.delete}
              canInviteDoctors={reservationPermissions.inviteDoctors}
              canSendPaymentWhatsapp={reservationPermissions.sendPaymentWhatsapp}
              canSendInvoiceWhatsapp={reservationPermissions.sendInvoiceWhatsapp}
            />
          </>
        )}
      </TableLayout>
      )}
    </>
  );
}