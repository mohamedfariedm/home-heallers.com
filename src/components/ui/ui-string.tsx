'use client';

import { useUiString } from '@/hooks/use-ui-string';

export function UiString({ value }: { value: string }) {
  const ui = useUiString();
  return <>{ui(value)}</>;
}
