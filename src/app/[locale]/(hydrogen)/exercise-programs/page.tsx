'use client';
import { PiFileText } from 'react-icons/pi';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import TableLayout from '@/app/[locale]/(hydrogen)/tables/table-layout';
import Spinner from '@/components/ui/spinner';
import CreateOrUpdateExerciseProgram from '@/app/shared/exercise-programs/program-form';
import ExerciseProgramsTable from '@/app/shared/exercise-programs/table';
import { useExercisePrograms } from '@/framework/exercise-programs';
import { useTranslation } from 'react-i18next';

export default function ExerciseProgramsPage() {
  const { t } = useTranslation('pages');
  const searchParams = useSearchParams();
  const pageHeader = {
    title: t('exercise_programs_title'),
    breadcrumb: [
      { href: '/', name: t('home') },
      { name: t('exercise_programs_title') },
    ],
  };
  const params = new URLSearchParams(searchParams);
  if (!params.get('page')) params.set('page', '1');
  if (!params.get('limit')) params.set('limit', '20');

  const { data, isLoading } = useExercisePrograms(params.toString());
  const [selectedColumns, setSelectedColumns] = useState<any[]>([]);

  return (
    <TableLayout
      title={pageHeader.title}
      description={t('exercise_programs_description')}
      icon={<PiFileText />}
      breadcrumb={pageHeader.breadcrumb}
      data={{
        columns: selectedColumns
          .filter((column) => column !== 'action')
          .map((column: string) =>
            column.replace(/\./g, '_').replace(/\s/g, '_')
          ),
        rows: [],
      }}
      fileName="exercise-programs/index"
      header="Program,Doctor,Patient,Status"
      createName={t('exercise_programs_create')}
      createElementButton={<CreateOrUpdateExerciseProgram />}
      customSize="960px"
      canExport={false}
    >
      {isLoading ? (
        <div className="m-auto">
          <Spinner size="lg" />
        </div>
      ) : (
        <ExerciseProgramsTable
          data={data?.data ?? []}
          getSelectedColumns={setSelectedColumns}
          totalItems={data?.meta?.total ?? 0}
        />
      )}
    </TableLayout>
  );
}
