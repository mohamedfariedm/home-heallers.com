'use client';

import AdminPageShell from '@/components/ui/admin-page-shell';
import ChannelCohortInsights from '@/app/shared/insights/channel-cohort';
import { useTranslation } from 'react-i18next';
import { PiUsersThreeBold } from 'react-icons/pi';

export default function ChannelCohortInsightsPage() {
  const { t } = useTranslation('insights');

  return (
    <AdminPageShell
      title={t('insights_channel_page_title', 'Channels & Cohorts')}
      description={t(
        'insights_channel_page_desc',
        'Which channels bring patients who stay and come back'
      )}
      icon={<PiUsersThreeBold />}
      breadcrumb={[
        { href: '/', name: t('insights_home', 'Home') },
        { name: t('insights_menu', 'Insights') },
        { name: t('insights_channel_page_title', 'Channels & Cohorts') },
      ]}
      maxWidth="full"
    >
      <ChannelCohortInsights />
    </AdminPageShell>
  );
}
