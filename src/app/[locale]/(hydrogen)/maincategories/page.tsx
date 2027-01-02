'use client';
import { PiListChecks } from 'react-icons/pi';
import CategoriesTable from '@/app/shared/maincategories/table';
import TableLayout from '@/app/[locale]/(hydrogen)/tables/table-layout';
import { useMainCategories } from '@/framework/maincategories ';
import Spinner from '@/components/ui/spinner';
import CategoryForm from '@/app/shared/maincategories/category-form';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function CategoriesTablePage() {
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
  const { data, isLoading } = useMainCategories(params.toString());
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
      fileName="categories/new_index_categories"
      type="BG"
      header="User,Created At"
      createName={t('categories_create')}
      createElementButton={<CategoryForm />}
      customSize="960px"
    >
      {isLoading ? (
        <div className="m-auto">
          <Spinner size="lg" />
        </div>
      ) : (
        <CategoriesTable
          data={data?.data?.categories}
          getSelectedColumns={setSelectedColumns}
          getSelectedRowKeys={setSelectedRowKeys}
          totalItems={data?.meta?.total}
        />
      )}
    </TableLayout>
  );
}
