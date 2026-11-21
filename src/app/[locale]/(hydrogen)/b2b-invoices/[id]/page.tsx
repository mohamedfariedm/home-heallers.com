'use client';

import { useParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import PageHeader from '@/app/shared/page-header';
import { Text } from '@/components/ui/text';
import { usePermissions } from '@/context/PermissionsContext';
import B2bInvoiceDetail from '@/app/shared/b2b-invoices/invoice-detail';
import { routes } from '@/config/routes';

export default function B2bInvoiceDetailPage() {
  const params = useParams();
  const id = String(params?.id ?? '');
  const { t } = useTranslation('b2b-invoices');
  const { permissions } = usePermissions();
  const canIssue = permissions?.includes('b2b.invoices.issue');

  return (
    <>
      <PageHeader
        title={t('detail_title')}
        breadcrumb={[
          { href: '/', name: t('breadcrumb_home') },
          { href: routes.b2bInvoices.index, name: t('title') },
          { name: id },
        ]}
      />
      {!canIssue ? (
        <Text className="p-8 text-center text-gray-600">
          {t('no_permission')}
        </Text>
      ) : (
        <B2bInvoiceDetail invoiceId={id} />
      )}
    </>
  );
}
