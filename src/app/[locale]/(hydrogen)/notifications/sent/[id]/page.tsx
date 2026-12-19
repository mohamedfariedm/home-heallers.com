'use client';

import PageHeader from '@/app/shared/page-header';
import SentNotificationDetailView from '@/app/shared/notifications/sent-detail';
import { useParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';

export default function SentNotificationDetailPage() {
  const { t } = useTranslation('pages');
  const params = useParams();
  const id = Number(params?.id);

  return (
    <>
      <PageHeader
        title={t('notification_details_title')}
        breadcrumb={[
          { href: '/', name: t('home') },
          { href: '/notifications?tab=sent', name: t('notifications_title') },
          { href: '/notifications?tab=sent', name: t('notifications_sent_history') },
          { name: `#${params?.id ?? ''}` },
        ]}
      />
      <SentNotificationDetailView notificationId={id} />
    </>
  );
}
