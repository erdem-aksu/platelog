import { NextResponse } from 'next/server';
import { reorderRoutines } from '@/lib/queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

async function handlePATCH(req: Request) {
  try {
    const body = await req.json();
    const profileId = body?.profileId;
    const routineIds = body?.routineIds;
    if (!profileId || !Array.isArray(routineIds)) {
      return NextResponse.json(
        { error: t('profileId ve routineIds zorunludur.') },
        { status: 400 }
      );
    }
    const routines = reorderRoutines(String(profileId), routineIds.map(String));
    return NextResponse.json({ routines });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const PATCH = withLocale(handlePATCH);
