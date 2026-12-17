import { NextResponse } from 'next/server';
import {
  deleteExercise,
  getExercise,
  getExerciseHistory,
  getExercisePRs,
  getExerciseStats,
  resolveProfileId,
  updateExercise,
} from '@/lib/queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

async function handleGET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const url = new URL(req.url);
    const profileId = resolveProfileId(url.searchParams.get('profileId'));

    const exercise = getExercise(id);
    if (!exercise) {
      return NextResponse.json({ error: t('Egzersiz bulunamadı.') }, { status: 404 });
    }

    const history = getExerciseHistory(id, profileId, 20);
    const pr = getExercisePRs(profileId, [id])[id] || null;
    const stats = getExerciseStats(id, profileId);
    return NextResponse.json({ exercise, history, pr, stats });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

async function handlePATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const exercise = updateExercise(id, {
      title: body.title,
      type: body.type,
      primary_muscle_group: body.primary_muscle_group,
      secondary_muscle_groups: body.secondary_muscle_groups,
      equipment: body.equipment,
      description: body.description,
      instructions: body.instructions,
      thumbnail_url: body.thumbnail_url,
      video_url: body.video_url,
      is_archived: typeof body.is_archived === 'boolean' ? body.is_archived : undefined,
    });
    if (!exercise) {
      return NextResponse.json({ error: t('Egzersiz bulunamadı.') }, { status: 404 });
    }
    return NextResponse.json({ exercise });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

async function handleDELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = deleteExercise(id);
    if (!deleted) {
      return NextResponse.json({ error: t('Egzersiz bulunamadı.') }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, 400);
  }
}

export const GET = withLocale(handleGET);
export const PATCH = withLocale(handlePATCH);
export const DELETE = withLocale(handleDELETE);
