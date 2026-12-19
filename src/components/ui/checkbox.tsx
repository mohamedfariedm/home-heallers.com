'use client';

import React from 'react';
import { Checkbox as RizzCheckbox } from 'rizzui';
import { useTranslation } from 'react-i18next';
import { translateUiNode } from '@/utils/translate-ui-string';

type CheckboxProps = React.ComponentProps<typeof RizzCheckbox>;

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox({ label, helperText, ...props }, ref) {
    const { t } = useTranslation('forms');
    return (
      <RizzCheckbox
        {...props}
        ref={ref}
        label={translateUiNode(label, t)}
        helperText={translateUiNode(helperText, t)}
      />
    );
  }
);

Checkbox.displayName = 'Checkbox';
