'use client';
import { PiFileText } from 'react-icons/pi';
import ContractsTable from '@/app/shared/contracts/table';
import TableLayout from '@/app/[locale]/(hydrogen)/tables/table-layout';
import { useContracts } from '@/framework/contracts';
import Spinner from '@/components/ui/spinner';
import ContractForm from '@/app/shared/contracts/contract-form';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function ContractsTablePage() {
  const { t } = useTranslation('pages');
  const searchParams = useSearchParams();
  const pageHeader = {
    title: t('contracts_title'),
    breadcrumb: [
      { href: '/', name: t('home') },
      { name: t('contracts_title') },
    ],
  };
  const params = new URLSearchParams(searchParams);
  if (!params.get('page')) params.set('page', '1');
  if (!params.get('limit')) params.set('limit', '10');
  
  const { data, isLoading } = useContracts(params.toString());
  const [selectedColumns, setSelectedColumns] = useState<any[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<any[]>([]);

  return (
    <TableLayout
      title={pageHeader.title}
      description={t('contracts_description')}
      icon={<PiFileText />}
      breadcrumb={pageHeader.breadcrumb}
      data={{
        columns: selectedColumns
          .filter((column) => column !== 'checked' && column !== 'action')
          .map((column: String) =>
            column.replace(/\./g, '_').replace(/\s/g, '_')
          ),
        rows: selectedRowKeys,
      }}
      fileName="contracts/index"
      header="Name,Owner Type,Contract Type,Assigned To,Creator,Updater,Communication,Times,Visit Date,Created At"
      createName={t('contracts_create')}
      customSize="960px"
      createElementButton={<ContractForm />}
    >
      {isLoading ? (
        <div className="m-auto">
          <Spinner size="lg" />
        </div>
      ) : (
        <ContractsTable
          data={data?.data || []}
          getSelectedColumns={setSelectedColumns}
          getSelectedRowKeys={setSelectedRowKeys}
          totalItems={data?.meta?.total || 0}
        />
      )}
    </TableLayout>
  );
}

