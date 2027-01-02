'use client';

import { useSearchParams } from 'next/navigation';
import { PiListChecks } from 'react-icons/pi';
import TableLayout from '@/app/[locale]/(hydrogen)/tables/table-layout';
import Spinner from '@/components/ui/spinner';
import { usePermissions } from '@/context/PermissionsContext';
import { useB2bSessions } from '@/framework/b2b';
import B2bSessionsTable from '@/app/shared/b2b-sessions/table';
import type { B2bSessionRow } from '@/types/b2b';
import { useTranslation } from 'react-i18next';

export default function B2bSessionsPage() {
  const { t } = useTranslation('pages');
  const { permissions } = usePermissions();
  const pageHeader = {
    title: t('b2b_sessions_title'),
    description: t('b2b_sessions_description'),
    breadcrumb: [
      { href: '/', name: t('home') },
      { name: t('b2b_sessions_title') },
    ],
  };
  const canVerify = permissions?.includes('b2b.sessions.verify');

  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams);
  if (!params.get('page')) params.set('page', '1');
  if (!params.get('limit')) params.set('limit', '20');

  const { data, isLoading } = useB2bSessions(params.toString());

  if (!canVerify) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-600 shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
        {t('no_permission')}
      </div>
    );
  }

  const raw = (data as any)?.data;
  const rows: B2bSessionRow[] = Array.isArray(raw)
    ? (raw as B2bSessionRow[])
    : [];

  return (
    <TableLayout
      title={pageHeader.title}
      description={pageHeader.description}
      icon={<PiListChecks />}
      breadcrumb={pageHeader.breadcrumb}
      data={{ columns: [], rows: [] }}
      fileName="b2b-sessions"
      header="Date,Referral,Center,Patient"
      canCreate={false}
      canImport={false}
      canExport={false}
    >
      {isLoading ? (
        <div className="m-auto">
          <Spinner size="lg" />
        </div>
      ) : (
        <B2bSessionsTable data={rows} isLoading={isLoading} />
      )}
    </TableLayout>
  );
}
