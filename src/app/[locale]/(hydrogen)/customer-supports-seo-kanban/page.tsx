'use client';

import Spinner from '@/components/ui/spinner';
import AdminPageShell, {
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from '@/components/ui/admin-page-shell';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  useCustomerSupport,
  useUpdateCustomerSupport,
} from '@/framework/customer-suport';
import CustomerSupportKanban from '@/app/shared/customer-suport/kanban-board';
import { useState, useEffect } from 'react';
import Pagination from '@/components/ui/pagination';
import { Button } from '@/components/ui/button';
import { useModal } from '@/app/shared/modal-views/use-modal';
import CreateOrUpdateCustomerSupport from '@/app/shared/customer-suport/suport-form';
import { PiGlobe, PiPlusBold } from 'react-icons/pi';
import KanbanFilters from '@/app/shared/customer-suport/kanban-filters';
import { UiString } from '@/components/ui/ui-string';
import KanbanStatisticsCards from '@/app/shared/customer-suport/kanban-statistics-cards';
import ExportButton from '@/app/shared/export-button';
import { usePermissions } from '@/context/PermissionsContext';
import { resolveCustomerSupportKanbanPermissions } from '@/app/shared/customer-suport/permissions';
import { resolveExportAccess } from '@/app/shared/export-permissions';
import { useKanbanStatusChange } from '@/app/shared/customer-suport/use-kanban-status-change';
import {
  KANBAN_FILTERABLE_COLUMNS,
  isFilterParamOfColumn,
} from '@/app/shared/customer-suport/kanban-filter-columns';
import {
  STATUS_COLUMNS,
  buildKanbanColumnData,
} from '@/app/shared/customer-suport/kanban-status-columns';
import { useEnsureDefaultDateRange } from '@/hooks/use-ensure-default-date-range';
import {
  applyDateRangeToParams,
  buildClearedFiltersParams,
  ensureDefaultDateParams,
} from '@/utils/default-date-range';
import cn from '@/utils/class-names';
import CustomerSupportViewTabs, {
  useCustomerSupportView,
} from '@/app/shared/customer-suport/view-switcher';
import NeverFollowedUpView from '@/app/shared/customer-suport/never-followed-up-view';
import { useSession } from 'next-auth/react';
import {
  isAdminRole,
  resolveEffectiveRoles,
} from '@/utils/kpi-export';

const pageHeader = {
  title: 'SEO Leads',
  description: 'Track and qualify SEO leads across the pipeline',
  breadcrumb: [
    {
      href: '/',
      name: 'Home',
    },
    {
      name: 'SEO Leads',
    },
  ],
};

const KANBAN_TYPE = 'seo' as const;

const parseSafePage = (value: string | null): number => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
};

function CustomerSupportsSeoKanbanView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { openModal } = useModal();
  const { permissions } = usePermissions();
  const { data: session } = useSession();
  const exportAccess = resolveExportAccess(permissions, 'customer_supports');
  const kanbanPermissions = resolveCustomerSupportKanbanPermissions(
    permissions,
    'seo'
  );
  const sessionUser = session?.user as
    | { id?: string | number; roles?: string[] }
    | undefined;
  const isAdmin = isAdminRole(
    resolveEffectiveRoles(sessionUser?.roles ?? [])
  );
  const currentUserId = sessionUser?.id ?? null;

  const { defaults: dateDefaults, skip: skipDateDefault } =
    useEnsureDefaultDateRange({
      mode: 'monthToDate',
    });
  const defaultDates = {
    date_from: dateDefaults.from,
    date_to: dateDefaults.to,
  };

  // Single page state for all columns
  const currentPage = parseSafePage(searchParams.get('page'));
  const [page, setPage] = useState(currentPage);
  const [filters, setFilters] = useState<Record<string, any>>({});

  // Sync page state with URL params
  useEffect(() => {
    const urlPage = parseSafePage(searchParams.get('page'));
    setPage((prev) => (prev === urlPage ? prev : urlPage));
  }, [searchParams]);

  // Keep URL page param valid (avoid page=NaN and other invalid values)
  useEffect(() => {
    const rawPage = searchParams.get('page');
    const safePage = parseSafePage(rawPage);
    if (rawPage !== String(safePage)) {
      const params = new URLSearchParams(searchParams.toString());
      params.set('page', String(safePage));
      router.replace(`?${params.toString()}`);
    }
  }, [searchParams, router]);

  // Initialize filters from URL params - sync whenever searchParams changes
  useEffect(() => {
    const initialFilters: Record<string, any> = {};
    const filterableColumns = [...KANBAN_FILTERABLE_COLUMNS];

    filterableColumns.forEach((key) => {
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
        } else {
          // ignore extra conditions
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

    // Always update filters to sync with URL (even if empty, to clear old filters)
    setFilters(initialFilters);
  }, [searchParams]);

  // Build filter params - single call without status filter
  // Read directly from searchParams to ensure filters from URL (e.g., from KanbanStatisticsCards links) are included
  const buildFilterParams = () => {
    const params = new URLSearchParams();
    
    // Copy all search params first (this includes filters from URL)
    searchParams.forEach((value, key) => {
      params.set(key, value);
    });
    
    // Override/ensure required params
    params.set('page', String(page));
    params.set('limit', '25'); // Get more items to distribute across columns
    params.set('type', KANBAN_TYPE);
    ensureDefaultDateParams(params, { mode: 'monthToDate' });

    return params.toString();
  };

  // Single API call to fetch all data
  const allData = useCustomerSupport(buildFilterParams());

  // Clamp current page to backend last_page once meta is available
  useEffect(() => {
    const rawLastPage = allData.data?.meta?.last_page;
    if (!rawLastPage) return;
    const lastPage = Number(rawLastPage);
    if (Number.isInteger(lastPage) && lastPage > 0 && page > lastPage) {
      const safePage = lastPage;
      setPage(safePage);
      const params = new URLSearchParams(searchParams.toString());
      params.set('page', String(safePage));
      router.replace(`?${params.toString()}`);
    }
  }, [allData.data?.meta?.last_page, page, searchParams, router]);

  // Combine all column data - filter from single API response
  const columnData = buildKanbanColumnData(allData.data, allData.isLoading);

  const { mutate: updateCustomerSupport } = useUpdateCustomerSupport();
  const allItems = allData.data?.data || [];

  const { handleStatusChange } = useKanbanStatusChange({
    allItems,
    canMoveStatus: kanbanPermissions.moveStatus,
    updateCustomerSupport,
  });

  const handlePageChange = (newPage: number) => {
    const safePage = Number.isInteger(newPage) && newPage > 0 ? newPage : 1;
    setPage(safePage);

    // Update URL params
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(safePage));
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleCreateClick = () => {
    if (!kanbanPermissions.create) return;
    openModal({
      view: <CreateOrUpdateCustomerSupport type="seo" />,
      customSize: '900px',
    });
  };

  const handleFilterChange = (
    newFilters: Record<string, any>,
    dates?: { date_from?: string; date_to?: string },
    assignment?: { assigned_to_id?: string; assignment_state?: string }
  ) => {
    setFilters(newFilters);
    setPage(1); // Reset to first page when filters change

    // Update URL params
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', '1');

    // Clear old filter params
    Object.keys(filters).forEach((key) => {
      Array.from(params.keys()).forEach((paramKey) => {
        if (paramKey.startsWith(`${key}_`)) params.delete(paramKey);
      });
    });

    if (dates) {
      applyDateRangeToParams(params, dates);
    }

    // Add new filter params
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

    params.set('type', KANBAN_TYPE);
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleClearFilters = () => {
    setFilters({});
    setPage(1);

    const params = buildClearedFiltersParams({
      extra: { type: KANBAN_TYPE },
    });
    router.replace(`?${params.toString()}`);
  };

  // Calculate total items from single API response
  const totalItems = allData.data?.meta?.total || 0;
  const pageSize = Number(allData.data?.meta?.per_page || 25);

  // Show pagination if we have any items (even if less than 5, to show page 1 of 1)
  const needsPagination = totalItems > 0;

  // Check if any column is loading
  const isLoading = Object.values(columnData).some((col) => col.isLoading);

  if (!kanbanPermissions.view) {
    return (
      <AdminPageShell
        title={pageHeader.title}
        description={pageHeader.description}
        icon={<PiGlobe />}
        breadcrumb={pageHeader.breadcrumb}
        maxWidth="full"
      >
        <div className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-600 shadow-sm">
          You do not have permission to view this page.
        </div>
      </AdminPageShell>
    );
  }

  return (
    <AdminPageShell
      title={pageHeader.title}
      description={pageHeader.description}
      icon={<PiGlobe />}
      breadcrumb={pageHeader.breadcrumb}
      maxWidth="full"
      wrapActions
      actions={
        <>
          <CustomerSupportViewTabs views={['kanban', 'never_followed_up']} />
          {kanbanPermissions.filter && (
            <KanbanFilters
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
              currentFilters={filters}
              currentDates={{
                date_from:
                  searchParams.get('date_from') ||
                  (!skipDateDefault ? defaultDates.date_from : undefined),
                date_to:
                  searchParams.get('date_to') ||
                  (!skipDateDefault ? defaultDates.date_to : undefined),
              }}
              currentAssignment={{
                assigned_to_id: searchParams.get('assigned_to_id') || '',
                assignment_state: searchParams.get('assignment_state') || '',
              }}
            />
          )}
          {kanbanPermissions.export && (
            <ExportButton
              data={{ columns: [], rows: [] }}
              fileName="customer-supports-seo"
              header="excel"
              hint={exportAccess.hint}
              type="operation"
              className={adminSecondaryButtonClass}
            />
          )}
          {kanbanPermissions.create && (
            <Button
              onClick={handleCreateClick}
              className={cn(adminPrimaryButtonClass, 'w-full @lg:w-auto')}
            >
              <PiPlusBold className="me-1.5 h-[17px] w-[17px]" />
              <UiString value="Create New Customer Support" />
            </Button>
          )}
        </>
      }
    >
      {isLoading ? (
        <div className="flex h-96 items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : (
        <div className="flex w-full flex-col gap-4">
          <KanbanStatisticsCards
            statistics={allData.data?.statistics}
            supportType={KANBAN_TYPE}
          />

          <div className="flex w-full gap-4 overflow-x-auto pb-4">
            <CustomerSupportKanban
              columns={STATUS_COLUMNS}
              columnData={columnData}
              onStatusChange={handleStatusChange}
              canMoveStatus={kanbanPermissions.moveStatus}
              canSendWhatsapp={kanbanPermissions.sendWhatsapp}
              canEdit={kanbanPermissions.update}
              canViewDetails={kanbanPermissions.viewDetails}
              canViewActivityLogs={kanbanPermissions.viewActivityLogs}
              canViewQualifications={
                kanbanPermissions.update || kanbanPermissions.moveStatus
              }
              canAssign={kanbanPermissions.assign}
              canSelfAssign={kanbanPermissions.assign}
              isAdmin={isAdmin}
              currentUserId={currentUserId}
            />
          </div>

          {needsPagination && (
            <div className="mt-8 flex w-full justify-center border-t border-gray-200 pt-6">
              <Pagination
                total={totalItems}
                current={page}
                pageSize={pageSize}
                onChange={handlePageChange}
                showLessItems={true}
                prevIconClassName="py-0 text-gray-500 !leading-[26px]"
                nextIconClassName="py-0 text-gray-500 !leading-[26px]"
              />
            </div>
          )}
        </div>
      )}
    </AdminPageShell>
  );
}

export default function CustomerSupportsSeoKanbanPage() {
  const view = useCustomerSupportView();

  if (view === 'never_followed_up') {
    return (
      <NeverFollowedUpView
        type={KANBAN_TYPE}
        title={pageHeader.title}
        description={pageHeader.description}
        icon={<PiGlobe />}
        breadcrumb={pageHeader.breadcrumb}
      />
    );
  }

  return <CustomerSupportsSeoKanbanView />;
}
