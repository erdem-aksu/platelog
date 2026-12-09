import { NextResponse } from 'next/server';
import { deleteGym, updateGym } from '@/lib/queries';
import { errorResponse } from '@/lib/http';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const gym = updateGym(id, {
      name: typeof body?.name === 'string' ? body.name : undefined,
      plate_inventory: Array.isArray(body?.plate_inventory) ? body.plate_inventory : undefined,
      bar_inventory: Array.isArray(body?.bar_inventory) ? body.bar_inventory : undefined,
      station_presets: Array.isArray(body?.station_presets) ? body.station_presets : undefined,
      fixed_dumbbells:
        typeof body?.fixed_dumbbells === 'boolean' ? body.fixed_dumbbells : undefined,
    });
    if (!gym) {
      return NextResponse.json({ error: 'Salon bulunamadı.' }, { status: 404 });
    }
    return NextResponse.json({ gym });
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
    const deleted = deleteGym(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Salon bulunamadı.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
