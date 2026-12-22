'use client';

import { Drawer as RizzDrawer } from 'rizzui';
import type { ComponentProps } from 'react';

type DrawerProps = ComponentProps<typeof RizzDrawer>;

function isArabicLocale() {
  if (typeof document !== 'undefined') {
    const lang = document.documentElement.getAttribute('lang') || '';
    if (lang.toLowerCase().startsWith('ar')) return true;
    if (document.documentElement.getAttribute('dir') === 'rtl') return true;
  }
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/ar')) {
    return true;
  }
  return false;
}

export function Drawer({ placement, ...props }: DrawerProps) {
  const resolvedPlacement =
    placement ?? (isArabicLocale() ? 'left' : 'right');
  return <RizzDrawer {...props} placement={resolvedPlacement} />;
}
