'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PiPlusBold } from 'react-icons/pi';
import { Button } from '@/components/ui/button';
import {
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from '@/components/ui/admin-page-shell';
import { useModal } from '@/app/shared/modal-views/use-modal';
import ExportButton from '@/app/shared/export-button';
import { resolveExportAccess } from '@/app/shared/export-permissions';
import { usePermissions } from '@/context/PermissionsContext';
import { useEnsureDefaultDateRange } from '@/hooks/use-ensure-default-date-range';
import {
  applyDateRangeToParams,
  buildClearedFiltersParams,
} from '@/utils/default-date-range';
import cn from '@/utils/class-names';
import { UiString } from '@/components/ui/ui-string';
import CreateOrUpdateCustomerSupport from './suport-form';
import KanbanFilters from './kanban-filters';
import CustomerSupportViewTabs, { useCustomerSupportView } from './view-switcher';
import { NEVER_FOLLOWED_UP_PARAM } from './support-view';
import { resolveCustomerSupportKanbanPermissions } from './permissions';
import {
  KANBAN_FILTERABLE_COLUMNS,
  isFilterParamOfColumn,
} from './kanban-filter-columns';

type Props = {
  type: 'marketing' | 'operation' | 'seo';
};

/**
 * Header actions shared by all views: view tabs, the kanban
 * filter drawer, export and create. Filters live in the URL, so all views
 * (and the data they fetch) stay in sync when the user switches tabs.
 */
export default function CustomerSupportHeaderActions({ type }: Props) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { openModal } = useModal();
  const view = useCustomerSupportView();
  const { permissions } = usePermissions();
  const exportAccess = resolveExportAccess(permissions, 'customer_supports');
  const perms = resolveCustomerSupportKanbanPermissions(permissions, type);

  const { defaults: dateDefaults, skip: skipDateDefault } =
    useEnsureDefaultDateRange({ mode: 'monthToDate' });

  const [filters, setFilters] = useState<Record<string, any>>({});

  // Rebuild the filter state from the URL whenever it changes
  useEffect(() => {
    const initialFilters: Record<string, any> = {};

    [...KANBAN_FILTERABLE_COLUMNS].forEach((key) => {
      const params: any = {};
      Array.from(searchParams.entries()).forEach(([paramKey, paramValue]) => {
        if (!isFilterParamOfColumn(paramKey, key)) return;
        const rest = paramKey.slice(key.length + 1); // after `${key}_`
        let op = rest;
        let logic: 'and' | 'or' | undefined;
        if (/_or$/.test(rest)) {
          op = rest.replace(/_or$/, '');
          logic = 'or';
        } else if (/_and$/.test(rest)) {
          op = rest.replace(/_and$/, '');
          logic = 'and';
        }
        if (!params.c1) {
          params.c1 = { op: op || 'equal', value: paramValue };
        } else if (!params.c2) {
          params.c2 = { op: op || 'equal', value: paramValue };
          params.logic = logic || params.logic || 'and';
        }
      });
      if (params.c1 || params.c2) {
        initialFilters[key] = {
          c1: params.c1 || { op: 'equal', value: '' },
          c2: params.c2 || { op: 'equal', value: '' },
          logic: params.logic || 'and',
        };
      }
    });

    setFilters(initialFilters);
  }, [searchParams]);

  const handleFilterChange = (
    newFilters: Record<string, any>,
    dates?: { date_from?: string; date_to?: string },
    assignment?: { assigned_to_id?: string; assignment_state?: string }
  ) => {
    setFilters(newFilters);

    const params = new URLSearchParams(searchParams.toString());
    params.set('page', '1');

    // Clear old filter params
    Object.keys(filters).forEach((key) => {
      Array.from(params.keys()).forEach((paramKey) => {
        if (paramKey.startsWith(`${key}_`)) params.delete(paramKey);
      });
    });

    if (dates) applyDateRangeToParams(params, dates);

    Object.entries(newFilters).forEach(([key, val]) => {
      const { c1, c2, logic } = val;
      if (c1?.value) params.set(`${key}_${c1.op}`, c1.value);
      if (c2?.value)
        params.set(`${key}_${c2.op}_${logic === 'or' ? 'or' : 'and'}`, c2.value);
    });

    params.delete('assigned_to_id');
    params.delete('assignment_state');
    if (assignment?.assigned_to_id) {
      params.set('assigned_to_id', assignment.assigned_to_id);
    }
    if (assignment?.assignment_state) {
      params.set('assignment_state', assignment.assignment_state);
    }

    params.set('type', type);
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleClearFilters = () => {
    setFilters({});
    const params = buildClearedFiltersParams({ extra: { type } });
    // Stay on the current view (tab)
    const view = searchParams.get('view');
    if (view) params.set('view', view);
    router.replace(`?${params.toString()}`);
  };

  const handleCreateClick = () => {
    if (!perms.create) return;
    openModal({
      view: <CreateOrUpdateCustomerSupport type={type} />,
      customSize: '900px',
    });
  };

  return (
    <>
      <CustomerSupportViewTabs
        views={type === 'seo' ? ['kanban', 'never_followed_up'] : undefined}
      />
      {perms.filter && (
        <KanbanFilters
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          currentFilters={filters}
          currentDates={{
            date_from:
              searchParams.get('date_from') ||
              (!skipDateDefault ? dateDefaults.from : undefined),
            date_to:
              searchParams.get('date_to') ||
              (!skipDateDefault ? dateDefaults.to : undefined),
          }}
          currentAssignment={{
            assigned_to_id: searchParams.get('assigned_to_id') || '',
            assignment_state: searchParams.get('assignment_state') || '',
          }}
        />
      )}
      {perms.export && (
        <ExportButton
          data={{ columns: [], rows: [] }}
          fileName={`customer-supports-${type}`}
          header="excel"
          hint={exportAccess.hint}
          type={type}
          extraParams={
            view === 'never_followed_up'
              ? { [NEVER_FOLLOWED_UP_PARAM]: '1' }
              : undefined
          }
          className={adminSecondaryButtonClass}
        />
      )}
      {perms.create && (
        <Button
          onClick={handleCreateClick}
          className={cn(adminPrimaryButtonClass, 'w-full @lg:w-auto')}
        >
          <PiPlusBold className="me-1.5 h-[17px] w-[17px]" />
          <UiString value="Create New Customer Support" />
        </Button>
      )}
    </>
  );
}
