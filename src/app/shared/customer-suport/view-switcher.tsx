'use client';

import { useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { PiKanban, PiTable, PiWarning } from 'react-icons/pi';
import cn from '@/utils/class-names';
import { UiString } from '@/components/ui/ui-string';
import {
  VIEW_PARAM,
  resolveCustomerSupportView,
  type CustomerSupportView,
} from './support-view';

/** Reads the active view from the URL (`?view=table`); defaults to kanban. */
export function useCustomerSupportView(): CustomerSupportView {
  const searchParams = useSearchParams();
  return resolveCustomerSupportView(searchParams.get(VIEW_PARAM));
}

const TABS: { key: CustomerSupportView; label: string; icon: React.ReactNode }[] =
  [
    { key: 'table', label: 'Table', icon: <PiTable className="h-4 w-4" /> },
    { key: 'kanban', label: 'Kanban', icon: <PiKanban className="h-4 w-4" /> },
    {
      key: 'never_followed_up',
      label: 'Never Followed Up',
      icon: <PiWarning className="h-4 w-4" />,
    },
  ];

type ViewTabsProps = {
  /** Views the page offers; all of them by default. */
  views?: CustomerSupportView[];
};

/** Tabs shown in the page header to swap between the views of the same leads. */
export default function CustomerSupportViewTabs({ views }: ViewTabsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const active = useCustomerSupportView();

  const switchView = useCallback(
    (view: CustomerSupportView) => {
      if (view === active) return;
      const params = new URLSearchParams(searchParams.toString());
      params.set(VIEW_PARAM, view);
      // Each view paginates differently, so restart from the first page.
      params.set('page', '1');
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [active, pathname, router, searchParams]
  );

  return (
    <div
      role="tablist"
      className="inline-flex max-w-full shrink-0 items-center gap-1 overflow-x-auto rounded-lg border border-gray-200 bg-gray-50 p-1"
    >
      {TABS.filter((tab) => !views || views.includes(tab.key)).map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={active === tab.key}
          onClick={() => switchView(tab.key)}
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
            active === tab.key
              ? 'bg-[#143087] text-white shadow-sm'
              : 'text-gray-600 hover:bg-white hover:text-[#143087]'
          )}
        >
          {tab.icon}
          <UiString value={tab.label} />
        </button>
      ))}
    </div>
  );
}
