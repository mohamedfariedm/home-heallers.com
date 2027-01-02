'use client';
import { PiBuildingsFill } from 'react-icons/pi';
import CentersTable from '@/app/shared/centers/table';
import TableLayout from '@/app/[locale]/(hydrogen)/tables/table-layout';
import { useCenters } from '@/framework/centers';
import Spinner from '@/components/ui/spinner';
import CenterForm from '@/app/shared/centers/center-form';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function CentersTablePage() {
  const { t } = useTranslation('pages');
  const searchParams = useSearchParams();
  const pageHeader = {
    title: t('centers_title'),
    breadcrumb: [
      { href: '/', name: t('home') },
      { name: t('centers_breadcrumb') },
    ],
  };
  const params = new URLSearchParams(searchParams);
  if (!params.get('page')) params.set('page', '1');
  if (!params.get('limit')) params.set('limit', '10');
  const { data, isLoading } = useCenters(params.toString());
  const [selectedColumns, setSelectedColumns] = useState<any[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<any[]>([]);
console.log('data', data);
  return (
    <TableLayout
      title={pageHeader.title}
      description={t('centers_description')}
      icon={<PiBuildingsFill />}
      breadcrumb={pageHeader.breadcrumb}
      data={{
        columns: selectedColumns
          .filter((column) => column !== 'checked' && column !== 'action')
          .map((column: String) =>
            column.replace(/\./g, '_').replace(/\s/g, '_')
          ),
        rows: selectedRowKeys,
      }}
      fileName="centers/index"
      header="Name,Phone,Email,Status,Created At"
      createName={t('centers_create')}
      createElementButton={<CenterForm />}
      customSize="960px"
    >
      {isLoading ? (
        <div className="m-auto">
          <Spinner size="lg" />
        </div>
      ) : (
        <CentersTable
          data={data?.data || []}
          getSelectedColumns={setSelectedColumns}
          getSelectedRowKeys={setSelectedRowKeys}
          totalItems={data?.meta?.total || 0}
        />
      )}
    </TableLayout>
  );
}
