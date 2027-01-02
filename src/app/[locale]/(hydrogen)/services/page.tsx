'use client';
import { PiRoadHorizon } from 'react-icons/pi';
import TableLayout from '@/app/[locale]/(hydrogen)/tables/table-layout';
import Spinner from '@/components/ui/spinner';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useServices } from '@/framework/services';
import ServicesTable from '@/app/shared/services/table';
import CreateOrUpdateServices from '@/app/shared/services/services-form';
import { useTranslation } from 'react-i18next';

export default function ServicesTablePage() {
  const { t } = useTranslation('pages');
  const searchParams = useSearchParams();
  const pageHeader = {
    title: t('services_title'),
    breadcrumb: [
      { href: '/', name: t('home') },
      { name: t('services_breadcrumb') },
    ],
  };
  const params = new URLSearchParams(searchParams);
  if (!params.get('page')) params.set('page', '1');
  if (!params.get('limit')) params.set('limit', '10');
  const { data, isLoading } = useServices(params.toString());
  const [selectedColumns, setSelectedColumns] = useState<any[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<any[]>([]);
  console.log('selectedRowKeys', data);

  return (
    <TableLayout
      title={pageHeader.title}
      description={t('services_description')}
      icon={<PiRoadHorizon />}
      breadcrumb={pageHeader.breadcrumb}
      data={{
        columns: selectedColumns
          .filter((column) => column !== 'checked' && column !== 'action')
          .map((column: String) =>
            column.replace(/\./g, '_').replace(/\s/g, '_')
          ),
        rows: selectedRowKeys,
      }}
      fileName="Services/index"
      header="User,Created At"
      createName={t('services_create')}
      createElementButton={<CreateOrUpdateServices />}
      customSize="960px"
    >
      {isLoading ? (
        <div className="m-auto">
          <Spinner size="lg" />
        </div>
      ) : (
        
        <ServicesTable
          data={data?.data}
          getSelectedColumns={setSelectedColumns}
          getSelectedRowKeys={setSelectedRowKeys}
          totalItems={data?.meta?.total}
        />
      )}
    </TableLayout>
  );
}
