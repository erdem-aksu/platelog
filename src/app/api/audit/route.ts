import { NextResponse } from 'next/server';
import { auditProgression, resolveProfileId } from '@/lib/queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';

async function handleGET(req: Request) {
  try {
    const url = new URL(req.url);
    const profileId = resolveProfileId(url.searchParams.get('profileId'));
    const items = auditProgression(profileId);
    return NextResponse.json({ items });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const GET = withLocale(handleGET);
