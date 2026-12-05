'use client';

import AdminPageShell from '@/components/ui/admin-page-shell';
import CapacityDemandInsights from '@/app/shared/insights/capacity-demand';
import { useTranslation } from 'react-i18next';
import { PiGaugeBold } from 'react-icons/pi';

export default function CapacityDemandInsightsPage() {
  const { t } = useTranslation('insights');

  return (
    <AdminPageShell
      title={t('insights_capacity_page_title', 'Capacity vs Demand')}
      description={t(
        'insights_capacity_page_desc',
        'Weekly demand per city, estimated capacity and a short forecast'
      )}
      icon={<PiGaugeBold />}
      breadcrumb={[
        { href: '/', name: t('insights_home', 'Home') },
        { name: t('insights_menu', 'Insights') },
        { name: t('insights_capacity_page_title', 'Capacity vs Demand') },
      ]}
      maxWidth="full"
    >
      <CapacityDemandInsights />
    </AdminPageShell>
  );
}
