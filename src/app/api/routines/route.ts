import { NextResponse } from 'next/server';
import { createRoutine, listRoutines } from '@/lib/queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

async function handleGET(req: Request) {
  try {
    const url = new URL(req.url);
    const profileId = url.searchParams.get('profileId') || undefined;
    const routines = listRoutines(profileId);
    return NextResponse.json({ routines });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

async function handlePOST(req: Request) {
  try {
    const body = await req.json();
    if (!body?.profile_id || !body?.title) {
      return NextResponse.json({ error: t('profile_id ve title zorunludur.') }, { status: 400 });
    }
    const routine = createRoutine({
      profile_id: body.profile_id,
      title: body.title,
      notes: body.notes ?? null,
      exercises: Array.isArray(body.exercises) ? body.exercises : [],
    });
    return NextResponse.json({ routine }, { status: 201 });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const GET = withLocale(handleGET);
export const POST = withLocale(handlePOST);
