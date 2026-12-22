'use client';

import { useTranslation } from 'react-i18next';

export function ClearFiltersLabel() {
  const { t } = useTranslation();
  return <>{t('shared_clear_filters', 'Clear Filters')}</>;
}
