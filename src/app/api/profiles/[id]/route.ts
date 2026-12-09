import { NextResponse } from 'next/server';
import { deleteProfile, updateProfile } from '@/lib/queries';
import { errorResponse } from '@/lib/http';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const profile = updateProfile(id, {
      name: body?.name,
      avatar_color: body?.avatar_color,
      theme: body?.theme === 'light' || body?.theme === 'dark' ? body.theme : undefined,
      active_gym_id: typeof body?.active_gym_id === 'string' ? body.active_gym_id : undefined,
      plate_inventory: Array.isArray(body?.plate_inventory) ? body.plate_inventory : undefined,
      bar_inventory: Array.isArray(body?.bar_inventory) ? body.bar_inventory : undefined,
      station_presets: Array.isArray(body?.station_presets) ? body.station_presets : undefined,
      fixed_dumbbells:
        typeof body?.fixed_dumbbells === 'boolean' ? body.fixed_dumbbells : undefined,
      nutrition_goals:
        body?.nutrition_goals && typeof body.nutrition_goals === 'object'
          ? body.nutrition_goals
          : undefined,
    });
    if (!profile) {
      return NextResponse.json({ error: 'Profil bulunamadı.' }, { status: 404 });
    }
    return NextResponse.json({ profile });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = deleteProfile(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Profil bulunamadı.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, 400);
  }
}
