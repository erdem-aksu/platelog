import { NextResponse } from 'next/server';
import { getProfileStats, resolveProfileId } from '@/lib/queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';

async function handleGET(req: Request) {
  try {
    const url = new URL(req.url);
    const profileId = resolveProfileId(url.searchParams.get('profileId'));
    const weeks = Number(url.searchParams.get('weeks') || 12);
    const stats = getProfileStats(profileId, weeks);
    return NextResponse.json(stats);
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const GET = withLocale(handleGET);
