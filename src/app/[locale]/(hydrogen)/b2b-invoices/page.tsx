'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { PiFileText } from 'react-icons/pi';
import TableLayout from '@/app/[locale]/(hydrogen)/tables/table-layout';
import Spinner from '@/components/ui/spinner';
import { usePermissions } from '@/context/PermissionsContext';
import { useB2bInvoices } from '@/framework/b2b';
import B2bInvoicesTable from '@/app/shared/b2b-invoices/table';
import IssueInvoiceButton from '@/app/shared/b2b-invoices/issue-wizard';
import type { B2bInvoice } from '@/types/b2b';

export default function B2bInvoicesPage() {
  const { t } = useTranslation('b2b-invoices');
  const { permissions } = usePermissions();
  const canIssue = permissions?.includes('b2b.invoices.issue');

  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams);
  if (!params.get('page')) params.set('page', '1');
  if (!params.get('limit')) params.set('limit', '20');

  const { data, isLoading } = useB2bInvoices(params.toString());

  if (!canIssue) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-600 shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
        {t('no_permission')}
      </div>
    );
  }

  const raw = (data as any)?.data;
  const rows: B2bInvoice[] = Array.isArray(raw) ? (raw as B2bInvoice[]) : [];

  return (
    <TableLayout
      title={t('title')}
      description={t(
        'page_description',
        'Issue and manage contract invoices for B2B centers'
      )}
      icon={<PiFileText />}
      breadcrumb={[
        { href: '/', name: t('breadcrumb_home') },
        { name: t('title') },
      ]}
      data={{ columns: [], rows: [] }}
      fileName="b2b-invoices"
      header="Number,Type,Center,Total"
      canCreate={false}
      canImport={false}
      canExport={false}
    >
      <div className="mb-4 flex justify-end">
        <IssueInvoiceButton />
      </div>
      {isLoading ? (
        <div className="m-auto">
          <Spinner size="lg" />
        </div>
      ) : (
        <B2bInvoicesTable data={rows} />
      )}
    </TableLayout>
  );
}
