import { NextResponse } from 'next/server';
import { createExercise, listExercises } from '@/lib/queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

async function handleGET(req: Request) {
  try {
    const url = new URL(req.url);
    const q = url.searchParams.get('q') || undefined;
    const muscle = url.searchParams.get('muscle') || undefined;
    const equipment = url.searchParams.get('equipment') || undefined;
    const customParam = url.searchParams.get('custom');
    const includeArchived = url.searchParams.get('includeArchived') === 'true';
    const limitParam = url.searchParams.get('limit');

    const exercises = listExercises({
      q,
      muscle,
      equipment,
      custom: customParam === 'true' ? true : customParam === 'false' ? false : undefined,
      includeArchived,
      limit: limitParam ? Number(limitParam) : undefined,
    });

    return NextResponse.json({ exercises, total: exercises.length });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

async function handlePOST(req: Request) {
  try {
    const body = await req.json();
    if (!body?.title || typeof body.title !== 'string' || !body.title.trim()) {
      return NextResponse.json({ error: t('Egzersiz adı gerekli.') }, { status: 400 });
    }
    const exercise = createExercise({
      title: body.title,
      type: body.type,
      primary_muscle_group: body.primary_muscle_group,
      secondary_muscle_groups: Array.isArray(body.secondary_muscle_groups)
        ? body.secondary_muscle_groups
        : [],
      equipment: body.equipment,
      description: body.description ?? null,
      instructions: Array.isArray(body.instructions) ? body.instructions : [],
      thumbnail_url: typeof body.thumbnail_url === 'string' && body.thumbnail_url ? body.thumbnail_url : null,
      video_url: typeof body.video_url === 'string' && body.video_url ? body.video_url : null,
    });
    return NextResponse.json({ exercise }, { status: 201 });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const GET = withLocale(handleGET);
export const POST = withLocale(handlePOST);
