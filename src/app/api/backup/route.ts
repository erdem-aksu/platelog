import { NextResponse } from 'next/server';
import { backupDatabase } from '@/lib/db';
import { exportNutritionBackupData } from '@/lib/nutrition-queries';
import {
  exportRoutineVersionData,
  getProfiles,
  importBackupData,
  listExercises,
  listGyms,
  listRoutines,
  listWorkouts,
} from '@/lib/queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

async function handleGET() {
  try {
    const gyms = listGyms();
    const profiles = getProfiles();
    const exercises = listExercises({ includeArchived: true });
    const routines = listRoutines();
    const workoutsByProfile: Record<string, unknown[]> = {};
    for (const p of profiles) {
      workoutsByProfile[p.id] = listWorkouts(p.id, 0, 0).workouts;
    }
    const nutritionData = exportNutritionBackupData(profiles.map((p) => p.id));

    const payload = {
      exported_at: new Date().toISOString(),
      gyms,
      profiles,
      exercises,
      routines,
      routineVersions: exportRoutineVersionData(),
      workoutsByProfile,
      foods: nutritionData.foods,
      recipeItems: nutritionData.recipeItems,
      bodyMeasurementsByProfile: nutritionData.bodyMeasurementsByProfile,
      nutritionLogsByProfile: nutritionData.nutritionLogsByProfile,
      hydrationLogsByProfile: nutritionData.hydrationLogsByProfile,
      calorieBurnLogsByProfile: nutritionData.calorieBurnLogsByProfile,
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="platelog-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

async function handlePOST(req: Request) {
  try {
    const body = await req.json();
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: t('Geçersiz yedek dosyası.') }, { status: 400 });
    }
    const hasKnownKey =
      Array.isArray(body.gyms) ||
      Array.isArray(body.profiles) ||
      Array.isArray(body.exercises) ||
      Array.isArray(body.routines) ||
      Array.isArray(body.foods) ||
      (body.workoutsByProfile && typeof body.workoutsByProfile === 'object') ||
      (body.bodyMeasurementsByProfile && typeof body.bodyMeasurementsByProfile === 'object') ||
      (body.nutritionLogsByProfile && typeof body.nutritionLogsByProfile === 'object') ||
      (body.hydrationLogsByProfile && typeof body.hydrationLogsByProfile === 'object') ||
      (body.calorieBurnLogsByProfile && typeof body.calorieBurnLogsByProfile === 'object');
    if (!hasKnownKey) {
      return NextResponse.json(
        { error: t('Yedek dosyasında profil, hareket, rutin veya antrenman verisi bulunamadı.') },
        { status: 400 }
      );
    }

    // Take a safety SQLite snapshot before applying any JSON restore
    backupDatabase({ force: true });

    const summary = importBackupData({
      gyms: body.gyms,
      profiles: body.profiles,
      exercises: body.exercises,
      routines: body.routines,
      routineVersions: body.routineVersions,
      workoutsByProfile: body.workoutsByProfile,
      foods: body.foods,
      recipeItems: body.recipeItems,
      bodyMeasurementsByProfile: body.bodyMeasurementsByProfile,
      nutritionLogsByProfile: body.nutritionLogsByProfile,
      hydrationLogsByProfile: body.hydrationLogsByProfile,
      calorieBurnLogsByProfile: body.calorieBurnLogsByProfile,
    });

    return NextResponse.json({ ok: true, summary });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const GET = withLocale(handleGET);
export const POST = withLocale(handlePOST);
