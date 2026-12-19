'use client';
import TableLayout from '@/app/[locale]/(hydrogen)/tables/table-layout';
import Spinner from '@/components/ui/spinner';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { PiListChecks } from 'react-icons/pi';
import { useCategories } from '@/framework/categories';
import CreateCategories from '@/app/shared/categories/create-categories';
import CategoryTable from '@/app/shared/categories/table';
import { useTranslation } from 'react-i18next';

export default function PermitionsTablePage() {
  const { t } = useTranslation('pages');
  const searchParams = useSearchParams();
  const pageHeader = {
    title: t('categories_title'),
    breadcrumb: [
      { href: '/', name: t('home') },
      { name: t('categories_breadcrumb') },
    ],
  };
  const params = new URLSearchParams(searchParams);
  if (!params.get('page')) params.set('page', '1');
  if (!params.get('limit')) params.set('limit', '10');
  const { data, isLoading } = useCategories(params.toString());
  const [selectedColumns, setSelectedColumns] = useState<any[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<any[]>([]);

  return (
    <TableLayout
      title={pageHeader.title}
      description={t('categories_description')}
      icon={<PiListChecks />}
      breadcrumb={pageHeader.breadcrumb}
      data={{
        columns: selectedColumns
          .filter((column) => column !== 'checked' && column !== 'action')
          .map((column: String) =>
            column.replace(/\./g, '_').replace(/\s/g, '_')
          ),
        rows: selectedRowKeys,
      }}
      fileName="Categories/index"
      header="Categories,Created At"
      createName={t('categories_create')}
      createElementButton={<CreateCategories />}
      customSize="1200px"
    >
      {isLoading ? (
        <div className="m-auto">
          <Spinner size="lg" />
        </div>
      ) : (
        <CategoryTable
          data={data?.data}
          getSelectedColumns={setSelectedColumns}
          getSelectedRowKeys={setSelectedRowKeys}
          totalItems={data?.meta?.total}
        />
      )}
    </TableLayout>
  );
}
