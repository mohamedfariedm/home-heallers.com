'use client';

import React from 'react';
import { Textarea as RizzTextarea } from 'rizzui';

type TextareaProps = React.ComponentProps<typeof RizzTextarea>;
import { useTranslation } from 'react-i18next';
import { translateUiNode } from '@/utils/translate-ui-string';

export type { TextareaProps };

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ label, placeholder, helperText, error, ...props }, ref) {
    const { t } = useTranslation('forms');
    return (
      <RizzTextarea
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
