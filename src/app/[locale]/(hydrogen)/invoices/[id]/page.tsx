'use client';

import PageHeader from '@/app/shared/page-header';
import InvoiceDetailView from '@/app/shared/zatca/invoice-detail-view';
import { resolveZatcaPermissions } from '@/app/shared/zatca/permissions';
import { usePermissions } from '@/context/PermissionsContext';
import { useSession } from 'next-auth/react';
import { useParams } from 'next/navigation';
import { Text } from '@/components/ui/text';
import { useTranslation } from 'react-i18next';

export default function InvoiceDetailPage() {
  const { t } = useTranslation('pages');
  const params = useParams();
  const id = String(params?.id ?? '');
  const { permissions } = usePermissions();
  const { data: session } = useSession();
  const effectivePermissions =
    (session?.user as { permissions?: string[] })?.permissions ?? permissions;
  const zatcaPermissions = resolveZatcaPermissions(effectivePermissions);

  const canView =
    zatcaPermissions.view || effectivePermissions.includes('invoices');

  return (
    <>
      <PageHeader
        title={t('invoice_detail_title')}
        breadcrumb={[
          { href: '/', name: t('home') },
          { href: '/invoices', name: t('invoices_title') },
          { href: '/invoices?tab=zatca', name: t('zatca') },
          { name: id },
        ]}
      />
      {!canView ? (
        <Text className="p-8 text-center text-gray-600">
          {t('invoices_no_permission')}
        </Text>
      ) : (
        <InvoiceDetailView invoiceId={id} permissions={zatcaPermissions} />
      )}
    </>
  );
}
