'use client';

import { Tooltip as RizzTooltip, type TooltipProps } from 'rizzui';
import { useUiString } from '@/hooks/use-ui-string';

export { modalTooltipClassName } from './tooltip-modal-class';

export function Tooltip({ content, ...props }: TooltipProps) {
  const ui = useUiString();

  return (
    <RizzTooltip
      {...props}
      content={(args) => {
        const result = typeof content === 'function' ? content(args) : content;
        return typeof result === 'string' ? ui(result) : result;
      }}
    />
  );
}
