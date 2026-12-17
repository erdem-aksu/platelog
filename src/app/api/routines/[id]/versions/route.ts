import { NextResponse } from 'next/server';
import {
  getRoutineVersionDetails,
  getRoutine,
  listRoutineVersions,
  restoreRoutineVersion,
} from '@/lib/queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

async function handleGET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!getRoutine(id)) {
      return NextResponse.json({ error: t('Rutin bulunamadı.') }, { status: 404 });
    }
    const requestedVersionId = new URL(req.url).searchParams.get('version_id');
    if (requestedVersionId !== null) {
      const versionId = Number(requestedVersionId);
      if (!Number.isSafeInteger(versionId) || versionId <= 0) {
        return NextResponse.json({ error: t('Geçerli bir rutin sürümü gerekli.') }, { status: 400 });
      }
      const version = getRoutineVersionDetails(id, versionId);
      if (!version) {
        return NextResponse.json({ error: t('Rutin sürümü bulunamadı.') }, { status: 404 });
      }
      return NextResponse.json({ version });
    }
    return NextResponse.json({ versions: listRoutineVersions(id) });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

async function handlePOST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const versionId = Number(body?.version_id);
    if (!Number.isSafeInteger(versionId) || versionId <= 0) {
      return NextResponse.json({ error: t('Geçerli bir rutin sürümü gerekli.') }, { status: 400 });
    }
    const routine = restoreRoutineVersion(id, versionId);
    if (!routine) {
      return NextResponse.json({ error: t('Rutin veya sürüm bulunamadı.') }, { status: 404 });
    }
    return NextResponse.json({ routine });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const GET = withLocale(handleGET);
export const POST = withLocale(handlePOST);
