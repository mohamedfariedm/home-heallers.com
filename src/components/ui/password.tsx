'use client';

import React from 'react';
import { Password as RizzPassword, type PasswordProps } from 'rizzui';
import { useTranslation } from 'react-i18next';
import { translateUiNode } from '@/utils/translate-ui-string';

export type { PasswordProps };

export const Password = React.forwardRef<HTMLInputElement, PasswordProps>(
  function Password({ label, placeholder, helperText, error, ...props }, ref) {
    const { t } = useTranslation('forms');
    return (
      <RizzPassword
        ref={ref}
        label={translateUiNode(label, t)}
        placeholder={
          typeof placeholder === 'string'
            ? String(translateUiNode(placeholder, t))
            : placeholder
        }
        helperText={translateUiNode(helperText, t)}
        error={
          typeof error === 'string' ? String(translateUiNode(error, t)) : error
        }
        {...props}
      />
    );
  }
);
