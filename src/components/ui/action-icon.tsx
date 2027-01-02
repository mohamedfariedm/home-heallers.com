'use client';

import { forwardRef } from 'react';
import { ActionIcon as RizzActionIcon, type ActionIconProps } from 'rizzui';
import { useUiString } from '@/hooks/use-ui-string';

export const ActionIcon = forwardRef<HTMLButtonElement, ActionIconProps>(
  function ActionIcon({ 'aria-label': ariaLabel, title, ...props }, ref) {
    const ui = useUiString();

    return (
      <RizzActionIcon
        {...props}
        ref={ref}
        aria-label={typeof ariaLabel === 'string' ? ui(ariaLabel) : ariaLabel}
        title={typeof title === 'string' ? ui(title) : title}
      />
    );
  }
);

ActionIcon.displayName = 'ActionIcon';
