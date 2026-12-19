'use client';

import React from 'react';
import { FieldError as RizzFieldError } from 'rizzui';
import { useTranslation } from 'react-i18next';
import { translateUiString } from '@/utils/translate-ui-string';

type FieldErrorProps = React.ComponentProps<typeof RizzFieldError>;

export function FieldError({ error, ...props }: FieldErrorProps) {
  const { t } = useTranslation('forms');
  return (
    <RizzFieldError
      {...props}
      error={typeof error === 'string' ? translateUiString(error, t) : error}
    />
  );
}
