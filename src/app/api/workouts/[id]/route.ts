import { NextResponse } from 'next/server';
import { deleteWorkout, getWorkout, updateWorkout } from '@/lib/queries';
import { errorResponse } from '@/lib/http';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const workout = getWorkout(id);
    if (!workout) {
      return NextResponse.json({ error: 'Antrenman bulunamadı.' }, { status: 404 });
    }
    return NextResponse.json({ workout });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const workout = updateWorkout(id, {
      title: body.title,
      description: body.description,
      calories_burned: body.calories_burned,
      start_time: body.start_time,
      end_time: body.end_time,
      exercises: body.exercises,
    });
    if (!workout) {
      return NextResponse.json({ error: 'Antrenman bulunamadı.' }, { status: 404 });
    }
    return NextResponse.json({ workout });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = deleteWorkout(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Antrenman bulunamadı.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, 500);
  }
}
