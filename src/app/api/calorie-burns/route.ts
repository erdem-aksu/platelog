import { NextResponse } from 'next/server';
import { addCalorieBurn, getDailyCalorieBurns } from '@/lib/nutrition-queries';
import { getLocalDateKey } from '@/lib/nutrition';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';

async function handleGET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const profileId = searchParams.get('profileId') || undefined;
    const dateKey = searchParams.get('date') || getLocalDateKey();
    const burns = getDailyCalorieBurns(profileId, dateKey);
    return NextResponse.json(burns);
  } catch (err) {
    return errorResponse(err, 500);
  }
}

async function handlePOST(req: Request) {
  try {
    const body = await req.json();
    const entry = addCalorieBurn({
      profile_id: body?.profile_id,
      date_key: body?.date_key,
      title: typeof body?.title === 'string' ? body.title : '',
      calories: Number(body?.calories),
      duration_minutes:
        body?.duration_minutes !== undefined && body?.duration_minutes !== null && body?.duration_minutes !== ''
          ? Number(body.duration_minutes)
          : null,
      notes: typeof body?.notes === 'string' ? body.notes : null,
    });
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    return errorResponse(err, 400);
  }
}

export const GET = withLocale(handleGET);
export const POST = withLocale(handlePOST);
