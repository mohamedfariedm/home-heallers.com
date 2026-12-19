'use client';
import { PiMapPinLineDuotone } from 'react-icons/pi';
import RegionsTable from '@/app/shared/regions/table';
import TableLayout from '@/app/[locale]/(hydrogen)/tables/table-layout';
import { useRegions } from '@/framework/regions';
import Spinner from '@/components/ui/spinner';
import RegionForm from '@/app/shared/regions/region-form';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useCountries } from '@/framework/countrues';
import CountriesTable from '@/app/shared/countries/table';
import UpdateCreateCountries from '@/app/shared/countries/counties-form';
import { useTranslation } from 'react-i18next';

export default function CountriesTablePage() {
  const { t } = useTranslation('pages');
  const searchParams = useSearchParams();
  const pageHeader = {
    title: t('countries_title'),
    breadcrumb: [
      { href: '/', name: t('home') },
      { name: t('countries_title') },
    ],
  };
  const params = new URLSearchParams(searchParams);
  if (!params.get('page')) params.set('page', '1');
  if (!params.get('limit')) params.set('limit', '10');
  const { data, isLoading } = useCountries(params.toString());
  const [selectedColumns, setSelectedColumns] = useState<any[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<any[]>([]);
  return (
    <TableLayout
      title={pageHeader.title}
      description={t('countries_description')}
      icon={<PiMapPinLineDuotone />}
      breadcrumb={pageHeader.breadcrumb}
      data={{
        columns: selectedColumns
          .filter((column) => column !== 'checked' && column !== 'action')
          .map((column: String) =>
            column.replace(/\./g, '_').replace(/\s/g, '_')
          ),
        rows: selectedRowKeys,
      }}
      fileName="Country/index"
      header="User,Created At"
      createName={t('countries_create')}
      createElementButton={<UpdateCreateCountries />}
      customSize="960px"
    >
      {isLoading ? (
        <div className="m-auto">
          <Spinner size="lg" />
        </div>
      ) : (
        <CountriesTable
          data={data?.data}
          getSelectedColumns={setSelectedColumns}
          getSelectedRowKeys={setSelectedRowKeys}
          totalItems={data?.meta?.total}
        />
      )}
    </TableLayout>
  );
}
