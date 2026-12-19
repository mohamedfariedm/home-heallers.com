'use client';

import React from 'react';
import { Input as RizzInput, type InputProps } from 'rizzui';
import { useTranslation } from 'react-i18next';
import { translateUiNode } from '@/utils/translate-ui-string';

export type { InputProps };

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input({ label, placeholder, helperText, error, ...props }, ref) {
    const { t } = useTranslation('forms');
    return (
      <RizzInput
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
