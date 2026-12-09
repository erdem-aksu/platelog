import { NextResponse } from 'next/server';
import { createProfile, getProfiles } from '@/lib/queries';
import { errorResponse } from '@/lib/http';

export async function GET() {
  try {
    const profiles = getProfiles();
    return NextResponse.json({ profiles });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body?.name || typeof body.name !== 'string' || !body.name.trim()) {
      return NextResponse.json({ error: 'Profil adı gerekli.' }, { status: 400 });
    }
    const profile = createProfile({
      name: body.name,
      avatar_color: body.avatar_color,
      theme: body.theme === 'light' || body.theme === 'dark' ? body.theme : undefined,
      active_gym_id: typeof body?.active_gym_id === 'string' ? body.active_gym_id : undefined,
      plate_inventory: Array.isArray(body?.plate_inventory) ? body.plate_inventory : undefined,
      bar_inventory: Array.isArray(body?.bar_inventory) ? body.bar_inventory : undefined,
      station_presets: Array.isArray(body?.station_presets) ? body.station_presets : undefined,
      fixed_dumbbells:
        typeof body?.fixed_dumbbells === 'boolean' ? body.fixed_dumbbells : undefined,
    });
    return NextResponse.json({ profile }, { status: 201 });
  } catch (err) {
    return errorResponse(err, 500);
  }
}
