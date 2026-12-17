import { NextResponse } from 'next/server';
import { getExercisePRs, getPreviousSetsForExercises, resolveProfileId } from '@/lib/queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';

async function handleGET(req: Request) {
  try {
    const url = new URL(req.url);
    const profileId = resolveProfileId(url.searchParams.get('profileId'));
    const routineId = url.searchParams.get('routineId')?.trim() || null;
    const rawIds = url.searchParams.get('exerciseIds') || '';
    const exerciseIds = rawIds
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const previousSets = getPreviousSetsForExercises(profileId, exerciseIds, routineId);
    const prs = getExercisePRs(profileId, exerciseIds);
    return NextResponse.json({ previousSets, prs });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const GET = withLocale(handleGET);
