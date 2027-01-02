'use client';

import React from 'react';
import { Switch as RizzSwitch } from 'rizzui';
import { useTranslation } from 'react-i18next';
import { translateUiNode } from '@/utils/translate-ui-string';

type SwitchProps = React.ComponentProps<typeof RizzSwitch>;

export const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(
  function Switch({ label, helperText, ...props }, ref) {
    const { t } = useTranslation('forms');
    return (
      <RizzSwitch
        {...props}
        ref={ref}
        label={translateUiNode(label, t)}
        helperText={translateUiNode(helperText, t)}
      />
    );
  }
);

Switch.displayName = 'Switch';
