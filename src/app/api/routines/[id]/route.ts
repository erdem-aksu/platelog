import { NextResponse } from 'next/server';
import { deleteRoutine, getRoutine, updateRoutine } from '@/lib/queries';
import { errorResponse } from '@/lib/http';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const routine = getRoutine(id);
    if (!routine) {
      return NextResponse.json({ error: 'Rutin bulunamadı.' }, { status: 404 });
    }
    return NextResponse.json({ routine });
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
    const routine = updateRoutine(id, {
      title: body.title,
      notes: body.notes,
      sort_order: body.sort_order,
      exercises: body.exercises,
    });
    if (!routine) {
      return NextResponse.json({ error: 'Rutin bulunamadı.' }, { status: 404 });
    }
    return NextResponse.json({ routine });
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
    const deleted = deleteRoutine(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Rutin bulunamadı.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, 500);
  }
}
