'use client';

import React from 'react';
import { Button as RizzButton, type ButtonProps } from 'rizzui';
import { useTranslation } from 'react-i18next';
import { translateUiNode } from '@/utils/translate-ui-string';

export type { ButtonProps };

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button({ children, ...props }, ref) {
    const { t } = useTranslation('forms');
    return (
      <RizzButton {...props} ref={ref}>
        {translateUiNode(children, t)}
      </RizzButton>
    );
  }
);

Button.displayName = 'Button';
