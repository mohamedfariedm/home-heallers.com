import { Suspense } from 'react';
import MultiStepFormOne from '@/app/shared/multi-step/multi-step-1';
import { metaObject } from '@/config/site.config';

export const metadata = {
  ...metaObject('Multi Step'),
};

export default function MultiStepFormPage() {
  return (
    <Suspense fallback={null}>
      <MultiStepFormOne />
    </Suspense>
  );
}
