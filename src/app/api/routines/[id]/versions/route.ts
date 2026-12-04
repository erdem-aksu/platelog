import { NextResponse } from 'next/server';
import {
  getRoutine,
  listRoutineVersions,
  restoreRoutineVersion,
} from '@/lib/queries';
import { errorResponse } from '@/lib/http';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!getRoutine(id)) {
      return NextResponse.json({ error: 'Rutin bulunamadı.' }, { status: 404 });
    }
    return NextResponse.json({ versions: listRoutineVersions(id) });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const versionId = Number(body?.version_id);
    if (!Number.isSafeInteger(versionId) || versionId <= 0) {
      return NextResponse.json({ error: 'Geçerli bir rutin sürümü gerekli.' }, { status: 400 });
    }
    const routine = restoreRoutineVersion(id, versionId);
    if (!routine) {
      return NextResponse.json({ error: 'Rutin veya sürüm bulunamadı.' }, { status: 404 });
    }
    return NextResponse.json({ routine });
  } catch (err) {
    return errorResponse(err, 500);
  }
}