'use client';

import AdminPageShell from '@/components/ui/admin-page-shell';
import CouponRoiInsights from '@/app/shared/insights/coupons';
import { useTranslation } from 'react-i18next';
import { PiTicketBold } from 'react-icons/pi';

export default function CouponRoiInsightsPage() {
  const { t } = useTranslation('insights');

  return (
    <AdminPageShell
      title={t('insights_coupons_page_title', 'Coupon ROI')}
      description={t(
        'insights_coupons_page_desc',
        'Discount given vs revenue returned, new vs existing patients'
      )}
      icon={<PiTicketBold />}
      breadcrumb={[
        { href: '/', name: t('insights_home', 'Home') },
        { name: t('insights_menu', 'Insights') },
        { name: t('insights_coupons_page_title', 'Coupon ROI') },
      ]}
      maxWidth="full"
    >
      <CouponRoiInsights />
    </AdminPageShell>
  );
}
