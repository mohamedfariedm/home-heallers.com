'use client'
import RolesTable from '@/app/shared/roles/roles-list/table';
import TableLayout from '@/app/[locale]/(hydrogen)/tables/table-layout';
import CreateRole, {
  ROLE_MODAL_CUSTOM_SIZE,
} from '@/app/shared/roles/roles-list/create-role';
// import { usePermissions } from '@/framework/roles';
import { useRoles } from '@/framework/roles';
import Spinner from '@/components/ui/spinner';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { PiPackageDuotone } from 'react-icons/pi';
import { useTranslation } from 'react-i18next';
// export const metadata = {
//   ...metaObject('Enhanced Table'),
// };

export default function RolesTablePage() {
    const { t } = useTranslation('pages');
    const searchParams = useSearchParams()
    const pageHeader = {
      title: t('roles_title'),
      breadcrumb: [
        { href: '/', name: t('home') },
        { name: t('roles_breadcrumb') },
      ],
    };
    const params = new URLSearchParams(searchParams)
    if(!params.get('page')) params.set('page', '1')
    if(!params.get('limit')) params.set('limit', '10')
    const { data, isLoading } = useRoles(params.toString());   
    const [selectedColumns, setSelectedColumns] = useState<any[]>([])
    const [selectedRowKeys, setSelectedRowKeys] = useState<any[]>([])   
    console.log('selectedRowKeys', data);
    
  return (
    <TableLayout
      title={pageHeader.title}
      description={t('roles_description')}
      icon={<PiPackageDuotone />}
      breadcrumb={pageHeader.breadcrumb}
      data={{columns: selectedColumns.filter((column) => column !== 'checked' && column !== 'action').map((column: String) => column.replace(/\./g, '_').replace(/\s/g, '_')), rows: selectedRowKeys}}
      fileName="roles/index"
      header="Role,Created At"
      createName={t('roles_create')}
      // isLoading={isPermissionsLoading}
      customSize={ROLE_MODAL_CUSTOM_SIZE}
      createElementButton={<CreateRole />}
    >
      {isLoading ? (
        <div className="m-auto">
            <Spinner size="lg" />
        </div>
      ) : (<RolesTable data={data?.data} getSelectedColumns={setSelectedColumns} getSelectedRowKeys={setSelectedRowKeys} totalItems={data?.meta?.total} />)}
    </TableLayout>
  );
}
