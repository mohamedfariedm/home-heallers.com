'use client';

import React from 'react';
import { Badge as RizzBadge } from 'rizzui';
import { useTranslation } from 'react-i18next';
import { translateUiNode } from '@/utils/translate-ui-string';

type BadgeProps = React.ComponentProps<typeof RizzBadge>;

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  function Badge({ children, ...props }, ref) {
    const { t } = useTranslation('forms');
    return (
      <RizzBadge {...props} ref={ref}>
        {translateUiNode(children, t)}
      </RizzBadge>
    );
  }
);

Badge.displayName = 'Badge';
