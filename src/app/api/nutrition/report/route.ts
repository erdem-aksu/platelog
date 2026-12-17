import { NextResponse } from 'next/server';
import { errorResponse } from '@/lib/http';
import { getLocalDateKey, parseLocalDateKey } from '@/lib/nutrition';
import { getNutritionWeekReport } from '@/lib/nutrition-queries';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

async function handleGET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const profileId = searchParams.get('profileId') || undefined;
    const selectedDate = searchParams.get('date') || getLocalDateKey();
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(selectedDate) ||
      getLocalDateKey(parseLocalDateKey(selectedDate)) !== selectedDate
    ) {
      return NextResponse.json({ error: t('Geçersiz rapor tarihi.') }, { status: 400 });
    }

    return NextResponse.json(getNutritionWeekReport(profileId, selectedDate));
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const GET = withLocale(handleGET);
