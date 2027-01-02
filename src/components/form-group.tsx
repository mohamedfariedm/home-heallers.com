'use client';

import type React from 'react';
import { useTranslation } from 'react-i18next';
import { translateUiString } from '@/utils/translate-ui-string';

interface FormGroupProps {
  title: string;
  children: React.ReactNode;
  className?: string;
}

export default function FormGroup({
  title,
  children,
  className = '',
}: FormGroupProps) {
  const { t } = useTranslation('forms');
  return (
    <div className={`space-y-2 ${className}`}>
      <label className="block text-sm font-medium text-gray-700">
        {translateUiString(title, t)}
      </label>
      {children}
    </div>
  );
}
