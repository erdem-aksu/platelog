import { NextResponse } from 'next/server';
import { deleteRoutine, getRoutine, updateRoutine } from '@/lib/queries';
import { errorResponse } from '@/lib/http';
import { parseJsonBody, updateRoutineSchema } from '@/lib/validation';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

async function handleGET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const routine = getRoutine(id);
    if (!routine) {
      return NextResponse.json({ error: t('Rutin bulunamadı.') }, { status: 404 });
    }
    return NextResponse.json({ routine });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

async function handlePUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await parseJsonBody(req, updateRoutineSchema);
    const routine = updateRoutine(id, {
      title: body.title,
      notes: body.notes,
      sort_order: body.sort_order,
      weekdays: body.weekdays,
      exercises: body.exercises,
    });
    if (!routine) {
      return NextResponse.json({ error: t('Rutin bulunamadı.') }, { status: 404 });
    }
    return NextResponse.json({ routine });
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
    const deleted = deleteRoutine(id);
    if (!deleted) {
      return NextResponse.json({ error: t('Rutin bulunamadı.') }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const GET = withLocale(handleGET);
export const PUT = withLocale(handlePUT);
export const DELETE = withLocale(handleDELETE);
