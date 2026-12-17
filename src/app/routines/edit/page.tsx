'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { RoutineEditor } from '@/components/RoutineEditor';
import { t } from '@/lib/i18n';

function EditRoutineContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id') || undefined;
  return <RoutineEditor routineId={id} />;
}

export default function EditRoutinePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-muted">{t('Yükleniyor...')}</div>}>
      <EditRoutineContent />
    </Suspense>
  );
}
