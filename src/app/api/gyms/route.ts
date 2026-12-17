import { NextResponse } from 'next/server';
import { createGym, listGyms, updateProfile } from '@/lib/queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

async function handleGET() {
  try {
    const gyms = listGyms();
    return NextResponse.json({ gyms });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

async function handlePOST(req: Request) {
  try {
    const body = await req.json();
    if (!body?.name || typeof body.name !== 'string' || !body.name.trim()) {
      return NextResponse.json({ error: t('Salon adı gerekli.') }, { status: 400 });
    }
    const preset =
      body.preset === 'commercial' || body.preset === 'home' ? body.preset : undefined;
    const gym = createGym({
      name: body.name,
      preset,
      copy_from_gym_id:
        typeof body.copy_from_gym_id === 'string' ? body.copy_from_gym_id : undefined,
      plate_inventory: Array.isArray(body.plate_inventory) ? body.plate_inventory : undefined,
      bar_inventory: Array.isArray(body.bar_inventory) ? body.bar_inventory : undefined,
      station_presets: Array.isArray(body.station_presets) ? body.station_presets : undefined,
      fixed_dumbbells:
        typeof body.fixed_dumbbells === 'boolean' ? body.fixed_dumbbells : undefined,
    });
    if (typeof body.profile_id === 'string' && body.profile_id.trim()) {
      updateProfile(body.profile_id.trim(), { active_gym_id: gym.id });
    }
    return NextResponse.json({ gym }, { status: 201 });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const GET = withLocale(handleGET);
export const POST = withLocale(handlePOST);
