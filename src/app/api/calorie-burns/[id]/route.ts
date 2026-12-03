import { NextResponse } from 'next/server';
import { deleteCalorieBurnEntry } from '@/lib/nutrition-queries';
import { errorResponse } from '@/lib/http';

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const profileId = searchParams.get('profileId') || undefined;
    const ok = deleteCalorieBurnEntry(Number(id), profileId);
    if (!ok) {
      return NextResponse.json({ error: 'Aktivite kaydı bulunamadı.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, 500);
  }
}
