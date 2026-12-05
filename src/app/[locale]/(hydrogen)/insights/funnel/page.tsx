'use client';

import AdminPageShell from '@/components/ui/admin-page-shell';
import FunnelInsights from '@/app/shared/insights/funnel';
import { useTranslation } from 'react-i18next';
import { PiFunnelBold } from 'react-icons/pi';

export default function FunnelInsightsPage() {
  const { t } = useTranslation('insights');

  return (
    <AdminPageShell
      title={t('insights_funnel_page_title', 'Booking Funnel')}
      description={t(
        'insights_funnel_page_desc',
        'Where bookings are lost, and whether abandoned-booking recovery works'
      )}
      icon={<PiFunnelBold />}
      breadcrumb={[
        { href: '/', name: t('insights_home', 'Home') },
        { name: t('insights_menu', 'Insights') },
        { name: t('insights_funnel_page_title', 'Booking Funnel') },
      ]}
      maxWidth="full"
    >
      <FunnelInsights />
    </AdminPageShell>
  );
}
