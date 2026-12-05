'use client';

import AdminPageShell from '@/components/ui/admin-page-shell';
import CancellationQualityInsights from '@/app/shared/insights/cancellation-quality';
import { useTranslation } from 'react-i18next';
import { PiWarningCircleBold } from 'react-icons/pi';

export default function CancellationQualityInsightsPage() {
  const { t } = useTranslation('insights');

  return (
    <AdminPageShell
      title={t('insights_cancellation_page_title', 'Cancellations & Quality')}
      description={t(
        'insights_cancellation_page_desc',
        'Why bookings are lost, what drives it, and how doctors perform'
      )}
      icon={<PiWarningCircleBold />}
      breadcrumb={[
        { href: '/', name: t('insights_home', 'Home') },
        { name: t('insights_menu', 'Insights') },
        { name: t('insights_cancellation_page_title', 'Cancellations & Quality') },
      ]}
      maxWidth="full"
    >
      <CancellationQualityInsights />
    </AdminPageShell>
  );
}
