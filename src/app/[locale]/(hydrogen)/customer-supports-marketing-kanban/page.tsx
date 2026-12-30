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
import { PiPhoneCall, PiPlusBold } from 'react-icons/pi';
import KanbanFilters from '@/app/shared/customer-suport/kanban-filters';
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
import { useCustomerSupportView } from '@/app/shared/customer-suport/view-switcher';
import CustomerSupportHeaderActions from '@/app/shared/customer-suport/header-actions';
import CustomerLookup from '@/app/shared/customer-lookup';
import CustomerSupportTableView from '@/app/shared/customer-suport/table-view';
import NeverFollowedUpView from '@/app/shared/customer-suport/never-followed-up-view';
import CustomerLookupSearch from '@/app/shared/customer-lookup/customer-lookup-search';
import { useSession } from 'next-auth/react';
import {
  isAdminRole,
  resolveEffectiveRoles,
} from '@/utils/kpi-export';

import { useTranslation } from 'react-i18next';

function useKanbanPageHeader() {
  const { t } = useTranslation('pages');
  return {
    title: t('outbound_title'),
    description: t('outbound_description'),
    breadcrumb: [
      { href: '/', name: t('home') },
      { name: t('outbound_title') },
    ],
  };
}

const KANBAN_TYPE = 'marketing' as const;

const parseSafePage = (value: string | null): number => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
};

function CustomerSupportsKanbanView() {
  const pageHeader = useKanbanPageHeader();
  const { t } = useTranslation('pages');
  const searchParams = useSearchParams();
  const router = useRouter();
  const { openModal } = useModal();
  const { permissions } = usePermissions();
  const { data: session } = useSession();
  const kanbanPermissions = resolveCustomerSupportKanbanPermissions(
    permissions,
    'marketing'
  );
  const sessionUser = session?.user as
    | { id?: string | number; roles?: string[] }
    | undefined;
  const isAdmin = isAdminRole(
    resolveEffectiveRoles(sessionUser?.roles ?? [])
  );
  const currentUserId = sessionUser?.id ?? null;

  // Single page state for all columns
  const currentPage = parseSafePage(searchParams.get('page'));
  const [page, setPage] = useState(currentPage);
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
        icon={<PiPhoneCall />}
        breadcrumb={pageHeader.breadcrumb}
        maxWidth="full"
      >
        <div className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-600 shadow-sm">
          {t('no_permission')}
        </div>
      </AdminPageShell>
    );
  }

  return (
    <AdminPageShell
      title={pageHeader.title}
      description={pageHeader.description}
      icon={<PiPhoneCall />}
      breadcrumb={pageHeader.breadcrumb}
      maxWidth="full"
      wrapActions
      actions={<CustomerSupportHeaderActions type={KANBAN_TYPE} />}
    >
      <CustomerLookupSearch className="mb-5" />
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
          <CustomerLookup scope="outbound" placeholder="Search outbound lead by name or phone" />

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
              supportType="marketing"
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

export default function CustomerSupportsKanbanPage() {
  const pageHeader = useKanbanPageHeader();
  const view = useCustomerSupportView();

  if (view === 'table') {
    return (
      <CustomerSupportTableView
        type={KANBAN_TYPE}
        title={pageHeader.title}
        description={pageHeader.description}
        breadcrumb={pageHeader.breadcrumb}
      />
    );
  }

  if (view === 'never_followed_up') {
    return (
      <NeverFollowedUpView
        type={KANBAN_TYPE}
        title={pageHeader.title}
        description={pageHeader.description}
        icon={<PiPhoneCall />}
        breadcrumb={pageHeader.breadcrumb}
      />
    );
  }

  return <CustomerSupportsKanbanView />;
}
