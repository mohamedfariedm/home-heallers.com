'use client';

import React from 'react';
import { useTranslation } from 'react-i18next';
import { OfferPopup } from '@/types/settings';
import {
  formatDateRangeSummary,
  formatFrequencySummary,
  formatTriggerSummary,
  formatUrlRulesSummary,
} from '@/utils/offers-popup-defaults';

interface OfferPopupSummaryProps {
  popup: OfferPopup;
}

export default function OfferPopupSummary({ popup }: OfferPopupSummaryProps) {
  const { t, i18n } = useTranslation('offers-popups');
  const lang = i18n.language === 'ar' ? 'ar' : 'en';
  const devicesLabel = t(`device_${popup.devices}`);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
        {t('summary')}
      </p>
      <ul className="space-y-2.5 text-sm text-gray-700">
        <li>
          <span className="font-medium text-gray-900">{t('summary_shows_on')} </span>
          {formatUrlRulesSummary(popup.url_rules, t)}
        </li>
        <li>
          <span className="font-medium text-gray-900">{t('summary_appears')} </span>
          {formatTriggerSummary(popup, t)}
        </li>
        <li>
          <span className="font-medium text-gray-900">{t('summary_runs')} </span>
          {formatDateRangeSummary(popup, t, lang)}
        </li>
        <li>
          <span className="font-medium text-gray-900">{t('summary_frequency')} </span>
          {formatFrequencySummary(popup, t)}
        </li>
        <li>
          <span className="font-medium text-gray-900">{t('summary_devices')} </span>
          {devicesLabel}
        </li>
        <li>
          <span className="font-medium text-gray-900">{t('summary_status')} </span>
          {t(popup.status === 'active' ? 'active' : 'inactive')}
        </li>
        <li>
          <span className="font-medium text-gray-900">{t('summary_priority')} </span>
          {popup.priority}
        </li>
        <li>
          <span className="font-medium text-gray-900">{t('summary_promo')} </span>
          {popup.coupon_code ||
            t(popup.coupon_id ? 'linked_coupon' : 'not_set')}
        </li>
      </ul>
    </div>
  );
}
