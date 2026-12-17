import { NextResponse } from 'next/server';
import { deleteCalorieBurnEntry } from '@/lib/nutrition-queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

async function handleDELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const profileId = searchParams.get('profileId') || undefined;
    const ok = deleteCalorieBurnEntry(Number(id), profileId);
    if (!ok) {
      return NextResponse.json({ error: t('Aktivite kaydı bulunamadı.') }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const DELETE = withLocale(handleDELETE);
