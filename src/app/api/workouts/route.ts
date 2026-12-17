import { NextResponse } from 'next/server';
import { backupDatabase } from '@/lib/db';
import { createWorkout, listWorkouts, resolveProfileId } from '@/lib/queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

async function handleGET(req: Request) {
  try {
    const url = new URL(req.url);
    const profileId = resolveProfileId(url.searchParams.get('profileId'));
    const limit = Math.min(Math.max(1, Number(url.searchParams.get('limit') || 30)), 100);
    const offset = Math.max(0, Number(url.searchParams.get('offset') || 0));

    const data = listWorkouts(profileId, limit, offset);
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err, 500);
  }
}

async function handlePOST(req: Request) {
  try {
    const body = await req.json();
    if (!body?.profile_id || !body?.title || !body?.start_time || !body?.end_time) {
      return NextResponse.json(
        { error: t('profile_id, title, start_time ve end_time zorunludur.') },
        { status: 400 }
      );
    }

    const workout = createWorkout({
      profile_id: body.profile_id,
      routine_id: body.routine_id ?? null,
      title: body.title,
      description: body.description ?? null,
      calories_burned: body.calories_burned,
      start_time: body.start_time,
      end_time: body.end_time,
      exercises: Array.isArray(body.exercises) ? body.exercises : [],
      updateRoutine: Boolean(body.updateRoutine),
      routineExercises: Array.isArray(body.routineExercises) ? body.routineExercises : undefined,
    });

    backupDatabase({ force: true });

    return NextResponse.json({ workout }, { status: 201 });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const GET = withLocale(handleGET);
export const POST = withLocale(handlePOST);
