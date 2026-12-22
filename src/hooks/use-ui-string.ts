'use client';

import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { translateUiString } from '@/utils/translate-ui-string';

export function useUiString() {
  const { t } = useTranslation('forms');
  return useCallback((value: string) => translateUiString(value, t), [t]);
}
