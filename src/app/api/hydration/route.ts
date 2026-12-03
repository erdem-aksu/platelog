import { NextResponse } from 'next/server';
import { addHydration, getDailyHydration } from '@/lib/nutrition-queries';
import { getLocalDateKey } from '@/lib/nutrition';
import { errorResponse } from '@/lib/http';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const profileId = searchParams.get('profileId') || undefined;
    const dateKey = searchParams.get('date') || getLocalDateKey();
    const hydration = getDailyHydration(profileId, dateKey);
    return NextResponse.json(hydration);
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const entry = addHydration({
      profile_id: body?.profile_id,
      date_key: body?.date_key,
      amount_ml: Number(body?.amount_ml),
    });
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    return errorResponse(err, 400);
  }
}
