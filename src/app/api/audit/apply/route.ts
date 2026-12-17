import { NextResponse } from 'next/server';
import { applyRoutineExerciseWeight } from '@/lib/queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

async function handlePOST(req: Request) {
  try {
    const body = await req.json();
    const routineId = typeof body?.routine_id === 'string' ? body.routine_id.trim() : '';
    const exerciseTemplateId =
      typeof body?.exercise_template_id === 'string' ? body.exercise_template_id.trim() : '';
    const newWeightKg = Number(body?.new_weight_kg);

    if (!routineId || !exerciseTemplateId || !Number.isFinite(newWeightKg) || newWeightKg <= 0) {
      return NextResponse.json(
        { error: t('routine_id, exercise_template_id ve geçerli new_weight_kg zorunludur.') },
        { status: 400 }
      );
    }

    const { routine, updatedSets } = applyRoutineExerciseWeight(
      routineId,
      exerciseTemplateId,
      newWeightKg
    );
    if (!routine || updatedSets === 0) {
      return NextResponse.json(
        { error: t('Rutin veya ilgili hareket bulunamadı.') },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, updatedSets, routine });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const POST = withLocale(handlePOST);
