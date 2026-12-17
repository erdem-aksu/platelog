import { NextResponse } from 'next/server';
import {
  listBodyMeasurements,
  upsertBodyMeasurement,
} from '@/lib/nutrition-queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';

async function handleGET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const profileId = searchParams.get('profileId') || undefined;
    const daysParam = searchParams.get('days');
    const days = daysParam ? Number(daysParam) : undefined;
    const summary = listBodyMeasurements(profileId, days);
    return NextResponse.json(summary);
  } catch (err) {
    return errorResponse(err, 500);
  }
}

async function handlePOST(req: Request) {
  try {
    const body = await req.json();
    const measurement = upsertBodyMeasurement({
      profile_id: body?.profile_id,
      date_key: body?.date_key,
      weight_kg: Number(body?.weight_kg),
      body_fat_pct:
        body?.body_fat_pct !== null && body?.body_fat_pct !== undefined && body?.body_fat_pct !== ''
          ? Number(body.body_fat_pct)
          : null,
      waist_cm:
        body?.waist_cm !== null && body?.waist_cm !== undefined && body?.waist_cm !== ''
          ? Number(body.waist_cm)
          : null,
      notes: typeof body?.notes === 'string' ? body.notes : null,
      measured_at: typeof body?.measured_at === 'string' ? body.measured_at : undefined,
    });
    return NextResponse.json({ measurement }, { status: 201 });
  } catch (err) {
    return errorResponse(err, 400);
  }
}

export const GET = withLocale(handleGET);
export const POST = withLocale(handlePOST);
