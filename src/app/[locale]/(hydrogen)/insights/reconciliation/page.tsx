'use client';

import AdminPageShell from '@/components/ui/admin-page-shell';
import ReconciliationInsights from '@/app/shared/insights/reconciliation';
import { useTranslation } from 'react-i18next';
import { PiScalesBold } from 'react-icons/pi';

export default function ReconciliationInsightsPage() {
  const { t } = useTranslation('insights');

  return (
    <AdminPageShell
      title={t('insights_reconciliation_page_title', 'Payments Reconciliation')}
      description={t(
        'insights_reconciliation_page_desc',
        'Reservations vs payment gateways vs invoices: find money that leaks'
      )}
      icon={<PiScalesBold />}
      breadcrumb={[
        { href: '/', name: t('insights_home', 'Home') },
        { name: t('insights_menu', 'Insights') },
        { name: t('insights_reconciliation_page_title', 'Payments Reconciliation') },
      ]}
      maxWidth="full"
    >
      <ReconciliationInsights />
    </AdminPageShell>
  );
}
