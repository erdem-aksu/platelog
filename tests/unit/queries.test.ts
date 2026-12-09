import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  calculateBmr,
  calculateDailyMovementCalories,
  getLocalDateKey,
  shiftDateKey,
} from '../../src/lib/nutrition';

const testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'platelog-test-'));
process.env.GYM_DB_PATH = path.join(testDir, 'gym.db');
process.env.GYM_BACKUP_DIR = path.join(testDir, 'backups');

let dbModule: typeof import('../../src/lib/db');
let queries: typeof import('../../src/lib/queries');
let nutritionQueries: typeof import('../../src/lib/nutrition-queries');

beforeAll(async () => {
  dbModule = await import('../../src/lib/db');
  queries = await import('../../src/lib/queries');
  nutritionQueries = await import('../../src/lib/nutrition-queries');
  dbModule.getDb();
});

afterAll(() => {
  if (globalThis.__gymDb) {
    globalThis.__gymDb.close();
    globalThis.__gymDb = undefined;
  }
  fs.rmSync(testDir, { recursive: true, force: true });
});

function createRoutine(title: string, exerciseId?: string) {
  return queries.createRoutine({
    profile_id: 'sporcu-1',
    title,
    notes: 'Original notes',
    exercises: exerciseId
      ? [
          {
            exercise_template_id: exerciseId,
            rest_seconds: 90,
            sets: [{ type: 'normal', weight_kg: 12, reps: 8 }],
          },
        ]
      : [],
  });
}

describe('routine version history', () => {
  it('restores a prior routine and records the replaced version', () => {
    const exercise = queries.createExercise({ title: 'Version test exercise' });
    const initial = createRoutine('Routine v1', exercise.id);
    queries.updateRoutine(initial.id, {
      title: 'Routine v2',
      notes: 'Updated notes',
      exercises: [],
    });

    const priorVersion = queries.listRoutineVersions(initial.id)[0];
    const restored = queries.restoreRoutineVersion(initial.id, priorVersion.id);

    expect(restored?.title).toBe('Routine v1');
    expect(restored?.notes).toBe('Original notes');
    expect(restored?.exercises).toHaveLength(1);
    expect(restored?.exercises[0].sets[0].weight_kg).toBe(12);
    expect(queries.listRoutineVersions(initial.id)).toMatchObject([
      { version_number: 2, title: 'Routine v2' },
      { version_number: 1, title: 'Routine v1' },
    ]);
  });

  it('rejects restoring a version belonging to a different routine', () => {
    const first = createRoutine('First routine');
    const second = createRoutine('Second routine');
    queries.updateRoutine(first.id, { title: 'First routine updated' });
    const version = queries.listRoutineVersions(first.id)[0];

    expect(queries.restoreRoutineVersion(second.id, version.id)).toBeNull();
    expect(queries.getRoutine(second.id)?.title).toBe('Second routine');
  });

  it('does not save a version when an update leaves the routine unchanged', () => {
    const routine = createRoutine('Unchanged routine');

    queries.updateRoutine(routine.id, { title: 'Unchanged routine' });

    expect(queries.listRoutineVersions(routine.id)).toHaveLength(0);
  });

  it('partially updates a routine set without overwriting omitted fields', () => {
    const exercise = queries.createExercise({ title: 'Partial update exercise' });
    const routine = createRoutine('Partial update routine', exercise.id);
    const routineExercise = routine.exercises[0];
    const set = routineExercise.sets[0];
    if (routineExercise.id === undefined || set.id === undefined) {
      throw new Error('Expected persisted routine exercise and set IDs.');
    }

    const result = queries.updateRoutineExercise(routine.id, routineExercise.id, {
      sets: [{ set_id: set.id!, reps: 10 }],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.routine.exercises[0]).toMatchObject({
      rest_seconds: 90,
      sets: [{ weight_kg: 12, reps: 10 }],
    });
    expect(result.changed).toBe(true);
    expect(queries.listRoutineVersions(routine.id)).toHaveLength(1);

    const invalid = queries.updateRoutineExercise(routine.id, routineExercise.id, {
      sets: [{ set_id: set.id + 100000, reps: 12 }],
    });
    expect(invalid).toEqual({ ok: false, reason: 'set_not_found' });
    expect(queries.getRoutine(routine.id)?.exercises[0].sets[0].reps).toBe(10);
  });

  it('keeps only the latest 30 versions per routine', () => {
    const routine = createRoutine('Capped routine v0');
    for (let version = 1; version <= 31; version++) {
      queries.updateRoutine(routine.id, { title: `Capped routine v${version}` });
    }

    const versions = queries.listRoutineVersions(routine.id);
    expect(versions).toHaveLength(30);
    expect(versions[0]).toMatchObject({ title: 'Capped routine v30', version_number: 31 });
    expect(versions[29].version_number).toBe(2);
  });

  it('trims existing histories to 30 versions during schema initialization', () => {
    const routine = createRoutine('Legacy routine');
    const insertVersion = dbModule
      .getDb()
      .prepare(
        `INSERT INTO routine_versions (routine_id, version_number, title, exercise_count, snapshot_json, created_at)
        VALUES (?, ?, ?, 0, '{}', ?)`
      );
    for (let version = 0; version < 31; version++) {
      insertVersion.run(
        routine.id,
        version + 1,
        `Legacy version ${version}`,
        new Date(Date.UTC(2026, 0, version + 1)).toISOString()
      );
    }

    dbModule.initSchema(dbModule.getDb());

    expect(
      dbModule
        .getDb()
        .prepare('SELECT COUNT(*) AS count FROM routine_versions WHERE routine_id = ?')
        .get(routine.id)?.count
    ).toBe(30);
  });

  it('numbers existing versions chronologically when initializing the version number column', () => {
    const routine = createRoutine('Migration numbering routine');
    const insertVersion = dbModule
      .getDb()
      .prepare(
        `INSERT INTO routine_versions (routine_id, version_number, title, exercise_count, snapshot_json, created_at)
         VALUES (?, ?, ?, 0, '{}', ?)`
      );
    insertVersion.run(routine.id, 1, 'Earlier version', '2026-01-01T10:00:00.000Z');
    insertVersion.run(routine.id, 2, 'Later version', '2026-01-02T10:00:00.000Z');
    dbModule.getDb().exec('DROP INDEX idx_routine_versions_routine_number');
    dbModule.getDb().exec('ALTER TABLE routine_versions DROP COLUMN version_number');

    dbModule.initSchema(dbModule.getDb());

    expect(queries.listRoutineVersions(routine.id)).toMatchObject([
      { title: 'Later version', version_number: 2 },
      { title: 'Earlier version', version_number: 1 },
    ]);
  });
});

describe('database backup status', () => {
  it('creates and verifies a SQLite backup', () => {
    const backupPath = dbModule.backupDatabase({ force: true });

    expect(backupPath).not.toBeNull();
    expect(fs.existsSync(backupPath!)).toBe(true);
    expect(dbModule.getDatabaseBackupStatus()).toMatchObject({
      health: 'healthy',
      fileName: path.basename(backupPath!),
    });
  });

  it('marks a malformed latest backup as corrupt', () => {
    fs.writeFileSync(path.join(process.env.GYM_BACKUP_DIR!, 'gym-9999-12-31.db'), 'not sqlite');

    expect(dbModule.getDatabaseBackupStatus().health).toBe('corrupt');
  });
});

describe('managed media cleanup', () => {
  it('removes the previous managed upload when media is replaced', () => {
    const uploadsDir = path.join(testDir, 'uploads');
    fs.mkdirSync(uploadsDir, { recursive: true });
    const oldMediaPath = path.join(uploadsDir, 'old-exercise-image.jpg');
    fs.writeFileSync(oldMediaPath, 'old image');
    const exercise = queries.createExercise({
      title: 'Media cleanup exercise',
      thumbnail_url: '/api/uploads/old-exercise-image.jpg',
    });

    queries.updateExercise(exercise.id, { thumbnail_url: null });

    expect(fs.existsSync(oldMediaPath)).toBe(false);
  });
});

describe('weekly nutrition report', () => {
  it('returns all seven days and averages only days with nutrition logs', () => {
    const profile = queries.createProfile({
      id: 'nutrition-week-report-test',
      name: 'Nutrition report test',
    });
    nutritionQueries.addNutritionLog({
      profile_id: profile.id,
      date_key: '2026-03-02',
      food_name: 'Monday meal',
      calories: 1200,
      protein_g: 100,
      carbs_g: 100,
      fat_g: 40,
    });
    nutritionQueries.addNutritionLog({
      profile_id: profile.id,
      date_key: '2026-03-04',
      food_name: 'Wednesday meal',
      calories: 1800,
      protein_g: 140,
      carbs_g: 160,
      fat_g: 60,
    });

    const report = nutritionQueries.getNutritionWeekReport(profile.id, '2026-03-05');
    const bmr = calculateBmr({
      weight_kg: 75,
      height_cm: 178,
      age: new Date().getFullYear() - 1995,
      sex: 'male',
    });
    const movementCalories = calculateDailyMovementCalories(bmr, 'mostly_sitting');

    expect(report.week_start).toBe('2026-03-02');
    expect(report.week_end).toBe('2026-03-08');
    expect(report.days).toHaveLength(7);
    expect(report.days_logged).toBe(2);
    expect(report.days[0]).toMatchObject({ date_key: '2026-03-02', has_logs: true, calories: 1200 });
    expect(report.days[1]).toMatchObject({ date_key: '2026-03-03', has_logs: false, calories: 0 });
    expect(report.avg_calories).toBe(1500);
    expect(report.avg_protein_g).toBe(120);
    expect(report.avg_carbs_g).toBe(130);
    expect(report.avg_fat_g).toBe(50);
    expect(report.total_intake_calories).toBe(3000);
    expect(report.days[0].bmr_calories).toBe(bmr);
    expect(report.days[0].movement_calories).toBe(movementCalories);
    expect(report.days[0].net_calories).toBe(1200 - bmr - movementCalories);
    expect(report.calorie_estimate_source).toBe('movement_level');
    expect(report.total_burned_calories).toBe(2 * (bmr + movementCalories));
    expect(report.total_deficit_calories).toBe(3000 - 2 * (bmr + movementCalories));
  });

  it('includes burned calories and deficit in the weekly report', () => {
    const profile = queries.createProfile({
      id: 'nutrition-report-burn-test',
      name: 'Burn report test',
    });
    nutritionQueries.addNutritionLog({
      profile_id: profile.id,
      date_key: '2026-03-03',
      food_name: 'Tuesday meal',
      calories: 2000,
    });
    nutritionQueries.addCalorieBurn({
      profile_id: profile.id,
      date_key: '2026-03-03',
      title: 'Yürüyüş',
      calories: 300,
    });
    queries.createWorkout({
      profile_id: profile.id,
      title: 'Baskın gün',
      calories_burned: 400,
      start_time: '2026-03-04T10:00:00',
      end_time: '2026-03-04T11:00:00',
      exercises: [],
    });

    const report = nutritionQueries.getNutritionWeekReport(profile.id, '2026-03-05');
    const bmr = calculateBmr({
      weight_kg: 75,
      height_cm: 178,
      age: new Date().getFullYear() - 1995,
      sex: 'male',
    });
    const movementCalories = calculateDailyMovementCalories(bmr, 'mostly_sitting');

    // Basal and movement expenditure are included; unlogged days remain excluded from weekly totals.
    const tuesday = report.days[1];
    const wednesday = report.days[2];
    expect(tuesday.bmr_calories).toBe(bmr);
    expect(tuesday.movement_calories).toBe(movementCalories);
    expect(tuesday.burned_calories).toBe(bmr + movementCalories + 300);
    expect(tuesday.workout_calories).toBe(0);
    expect(tuesday.manual_burn_calories).toBe(300);
    expect(tuesday.net_calories).toBe(2000 - bmr - movementCalories - 300);
    expect(wednesday.bmr_calories).toBe(bmr);
    expect(wednesday.burned_calories).toBe(bmr + movementCalories + 400);
    expect(wednesday.workout_calories).toBe(400);
    expect(wednesday.net_calories).toBeNull();
    expect(report.total_intake_calories).toBe(2000);
    expect(report.total_burned_calories).toBe(bmr + movementCalories + 300);
    expect(report.total_deficit_calories).toBe(2000 - bmr - movementCalories - 300);
    expect(report.estimated_weight_change_kg).toBe(
      Math.round(((2000 - bmr - movementCalories - 300) / 7700) * 100) / 100
    );
  });

  it('calibrates movement expenditure from intake, activity, and weight trends', () => {
    const profile = queries.createProfile({
      id: 'nutrition-report-calibrated-test',
      name: 'Calibrated burn report test',
    });
    const dates = Array.from({ length: 28 }, (_, index) => {
      const date = new Date(2026, 1, 2 + index, 12);
      return date.toISOString().slice(0, 10);
    });

    for (const dateKey of dates) {
      nutritionQueries.addNutritionLog({
        profile_id: profile.id,
        date_key: dateKey,
        food_name: 'Daily intake',
        calories: 2000,
      });
      nutritionQueries.addCalorieBurn({
        profile_id: profile.id,
        date_key: dateKey,
        title: 'Recorded activity',
        calories: 100,
      });
    }

    for (const measurement of [
      { date_key: '2026-02-02', weight_kg: 75 },
      { date_key: '2026-02-09', weight_kg: 74.93 },
      { date_key: '2026-02-16', weight_kg: 74.86 },
      { date_key: '2026-02-23', weight_kg: 74.79 },
    ]) {
      nutritionQueries.upsertBodyMeasurement({
        profile_id: profile.id,
        ...measurement,
      });
    }

    nutritionQueries.addNutritionLog({
      profile_id: profile.id,
      date_key: '2026-03-03',
      food_name: 'Report day intake',
      calories: 1900,
    });
    nutritionQueries.addCalorieBurn({
      profile_id: profile.id,
      date_key: '2026-03-03',
      title: 'Report day activity',
      calories: 300,
    });

    const report = nutritionQueries.getNutritionWeekReport(profile.id, '2026-03-05');
    const bmr = calculateBmr({
      weight_kg: 74.79,
      height_cm: 178,
      age: new Date().getFullYear() - 1995,
      sex: 'male',
    });
    const calibratedMovement = Math.round(2000 + 0.01 * 7700 - 100 - bmr);
    const daily = nutritionQueries.getDailyNutrition(profile.id, '2026-03-02');

    expect(report.calorie_estimate_source).toBe('weight_trend');
    expect(report.days[1].movement_calories).toBe(calibratedMovement);
    expect(report.days[1].burned_calories).toBe(bmr + calibratedMovement + 300);
    expect(report.days[1].net_calories).toBe(1900 - bmr - calibratedMovement - 300);
    expect(daily.energy_balance.calorie_estimate_source).toBe('weight_trend');
    expect(daily.energy_balance.base_burn_calories).toBe(bmr + calibratedMovement);
  });

  it('filters frequent foods by meal while retaining an all-meals option', () => {
    const profile = queries.createProfile({
      id: 'nutrition-frequent-meal-test',
      name: 'Frequent food meal test',
    });
    const breakfastFood = nutritionQueries.createCustomFood({
      name: 'Breakfast food',
      brand: 'Breakfast brand',
      calories_per_100: 100,
      protein_per_100: 10,
      carbs_per_100: 10,
      fat_per_100: 2,
    });
    const lunchFood = nutritionQueries.createCustomFood({
      name: 'Lunch food',
      calories_per_100: 150,
      protein_per_100: 12,
      carbs_per_100: 15,
      fat_per_100: 4,
    });
    nutritionQueries.addNutritionLog({
      profile_id: profile.id,
      date_key: '2026-03-02',
      meal_type: 'breakfast',
      food_id: breakfastFood.id,
      grams: 100,
    });
    nutritionQueries.addNutritionLog({
      profile_id: profile.id,
      date_key: '2026-03-02',
      meal_type: 'lunch',
      food_id: lunchFood.id,
      grams: 100,
    });

    expect(nutritionQueries.getFrequentFoods(profile.id, 30, 'breakfast').map((food) => food.id)).toEqual([
      breakfastFood.id,
    ]);
    expect(nutritionQueries.getFrequentFoods(profile.id, 30).map((food) => food.id)).toEqual(
      expect.arrayContaining([breakfastFood.id, lunchFood.id])
    );
    expect(nutritionQueries.getFrequentFoods(profile.id, 30, 'breakfast')[0].brand).toBe(
      'Breakfast brand'
    );
  });

  it('returns null averages when the selected week has no logged days', () => {
    const profile = queries.createProfile({
      id: 'nutrition-empty-week-report-test',
      name: 'Empty nutrition report test',
    });

    const report = nutritionQueries.getNutritionWeekReport(profile.id, '2026-03-12');

    expect(report.days).toHaveLength(7);
    expect(report.days_logged).toBe(0);
    expect(report.avg_calories).toBeNull();
    expect(report.avg_protein_g).toBeNull();
    expect(report.avg_carbs_g).toBeNull();
    expect(report.avg_fat_g).toBeNull();
  });

  it('includes weekly expenditure, deficit, and estimated weight change in nutrition summary', () => {
    const profile = queries.createProfile({
      id: 'nutrition-weekly-summary-test',
      name: 'Weekly summary test',
    });
    const todayKey = getLocalDateKey();
    const yesterdayKey = shiftDateKey(todayKey, -1);

    nutritionQueries.addNutritionLog({
      profile_id: profile.id,
      date_key: todayKey,
      food_name: 'Summary test meal',
      calories: 1800,
      protein_g: 140,
      carbs_g: 150,
      fat_g: 60,
    });
    nutritionQueries.addCalorieBurn({
      profile_id: profile.id,
      date_key: todayKey,
      title: 'Bisiklet',
      calories: 250,
    });
    // Ensure a workout on an unlogged day (only if yesterday is in the same week, or just verify alignment with getNutritionWeekReport)
    nutritionQueries.addCalorieBurn({
      profile_id: profile.id,
      date_key: yesterdayKey,
      title: 'Yürüyüş',
      calories: 150,
    });

    const summary = nutritionQueries.getNutritionWeeklyCorrelation(profile.id, 2);
    const report = nutritionQueries.getNutritionWeekReport(profile.id, todayKey);
    const previousWeek = summary[0];
    const currentWeek = summary[1];

    expect(previousWeek).toMatchObject({
      days_logged: 0,
      total_intake_calories: null,
      total_burned_calories: null,
      total_deficit_calories: null,
      avg_burned_calories: null,
      estimated_weight_change_kg: null,
    });

    expect(currentWeek).toMatchObject({
      week_start: report.week_start,
      days_logged: report.days_logged,
      avg_calories: report.avg_calories,
      total_intake_calories: report.total_intake_calories,
      total_burned_calories: report.total_burned_calories,
      total_deficit_calories: report.total_deficit_calories,
      avg_burned_calories: Math.round((report.total_burned_calories ?? 0) / report.days_logged),
      estimated_weight_change_kg: report.estimated_weight_change_kg,
      calorie_estimate_source: report.calorie_estimate_source,
    });
  });
});

describe('JSON backup restore', () => {
  it('round-trips routine version history through a JSON backup', () => {
    const exercise = queries.createExercise({ title: 'Backup history exercise' });
    const routine = createRoutine('Backup routine v1', exercise.id);
    queries.updateRoutine(routine.id, { title: 'Backup routine v2' });
    const routineBackup = queries.getRoutine(routine.id);
    const versionBackup = queries
      .exportRoutineVersionData()
      .filter((version) => version.routine_id === routine.id);

    queries.importBackupData({
      routines: routineBackup ? [routineBackup] : [],
      routineVersions: versionBackup,
    });

    expect(queries.listRoutineVersions(routine.id)).toHaveLength(1);
    expect(queries.listRoutineVersions(routine.id)[0].title).toBe('Backup routine v1');
  });

  it('imports profile data transactionally', () => {
    const summary = queries.importBackupData({
      profiles: [{ id: 'backup-restore-test', name: 'Imported profile' }],
    });

    expect(summary.profiles).toBe(1);
    expect(
      dbModule
        .getDb()
        .prepare('SELECT name FROM profiles WHERE id = ?')
        .get('backup-restore-test')?.name
    ).toBe('Imported profile');
  });
});

describe('getPreviousSetsForExercises', () => {
  it('prefers sets from the same routine and falls back to overall latest when missing in routine', () => {
    const profile = queries.createProfile({
      id: 'prev-sets-routine-test',
      name: 'Prev Sets Test',
    });
    const exerciseA = queries.createExercise({ title: 'Prev Sets Curl' });
    const exerciseB = queries.createExercise({ title: 'Prev Sets Row' });

    const routineThursday = queries.createRoutine({
      profile_id: profile.id,
      title: 'Perşembe Çekiş',
      exercises: [],
    });
    const routineSaturday = queries.createRoutine({
      profile_id: profile.id,
      title: 'Cumartesi Üst',
      exercises: [],
    });
    const routineNew = queries.createRoutine({
      profile_id: profile.id,
      title: 'Yeni Rutin',
      exercises: [],
    });

    queries.createWorkout({
      profile_id: profile.id,
      routine_id: routineThursday.id,
      title: 'Perşembe',
      start_time: '2026-03-05T10:00:00.000Z',
      end_time: '2026-03-05T10:45:00.000Z',
      exercises: [
        {
          exercise_template_id: exerciseA.id,
          sets: [{ type: 'normal', weight_kg: 22, reps: 10, completed: true }],
        },
      ],
    });

    queries.createWorkout({
      profile_id: profile.id,
      routine_id: routineSaturday.id,
      title: 'Cumartesi',
      start_time: '2026-03-07T10:00:00.000Z',
      end_time: '2026-03-07T10:45:00.000Z',
      exercises: [
        {
          exercise_template_id: exerciseA.id,
          sets: [{ type: 'normal', weight_kg: 17, reps: 12, completed: true }],
        },
        {
          exercise_template_id: exerciseB.id,
          sets: [{ type: 'normal', weight_kg: 40, reps: 8, completed: true }],
        },
      ],
    });

    const thursdayPrev = queries.getPreviousSetsForExercises(
      profile.id,
      [exerciseA.id, exerciseB.id],
      routineThursday.id
    );
    expect(thursdayPrev[exerciseA.id][0]).toMatchObject({ weight_kg: 22, reps: 10 });
    expect(thursdayPrev[exerciseB.id][0]).toMatchObject({ weight_kg: 40, reps: 8 });

    const newRoutinePrev = queries.getPreviousSetsForExercises(
      profile.id,
      [exerciseA.id],
      routineNew.id
    );
    expect(newRoutinePrev[exerciseA.id][0]).toMatchObject({ weight_kg: 17, reps: 12 });

    const generalPrev = queries.getPreviousSetsForExercises(profile.id, [exerciseA.id]);
    expect(generalPrev[exerciseA.id][0]).toMatchObject({ weight_kg: 17, reps: 12 });
  });
});

describe('shared gyms and multi-gym selection', () => {
  it('shares the default home gym across profiles and reflects updates on both', () => {
    const p1 = queries.createProfile({ id: 'gym-share-a', name: 'Sporcu A' });
    const p2 = queries.createProfile({ id: 'gym-share-b', name: 'Sporcu B' });

    expect(p1.active_gym_id).toBe(p2.active_gym_id);

    queries.updateGym(p1.active_gym_id, {
      plate_inventory: [{ weight_kg: 10, count: 4, bore: 'wide' }],
      fixed_dumbbells: false,
    });

    const refreshed = queries.getProfiles();
    const rp1 = refreshed.find((p) => p.id === p1.id)!;
    const rp2 = refreshed.find((p) => p.id === p2.id)!;
    expect(rp1.plate_inventory).toEqual([{ weight_kg: 10, count: 4, bore: 'wide' }]);
    expect(rp2.plate_inventory).toEqual([{ weight_kg: 10, count: 4, bore: 'wide' }]);

    // Detach Sporcu B by cloning Sporcu A's gym
    const detachedGym = queries.createGym({
      name: `${rp2.name} Salonu`,
      copy_from_gym_id: rp2.active_gym_id,
    });
    queries.updateProfile(rp2.id, { active_gym_id: detachedGym.id });
    queries.updateGym(detachedGym.id, {
      plate_inventory: [{ weight_kg: 15, count: 2, bore: 'wide' }],
    });

    const afterDetach = queries.getProfiles();
    expect(afterDetach.find((p) => p.id === p1.id)!.plate_inventory).toEqual([
      { weight_kg: 10, count: 4, bore: 'wide' },
    ]);
    expect(afterDetach.find((p) => p.id === p2.id)!.plate_inventory).toEqual([
      { weight_kg: 15, count: 2, bore: 'wide' },
    ]);
  });

  it('supports switching one profile to a commercial gym preset without affecting others', () => {
    const homeProfile = queries.createProfile({ id: 'gym-home-user', name: 'Home User' });
    const gymUser = queries.createProfile({ id: 'gym-commercial-user', name: 'Gym User' });

    const commercialGym = queries.createGym({
      name: 'Ticari Salon',
      preset: 'commercial',
    });

    expect(commercialGym.fixed_dumbbells).toBe(true);
    expect(commercialGym.station_presets).toEqual([]);
    expect(commercialGym.bar_inventory.find((b) => b.id === 'barbell')?.bar_weight_kg).toBe(20);

    queries.updateProfile(gymUser.id, { active_gym_id: commercialGym.id });

    const profiles = queries.getProfiles();
    const updatedHome = profiles.find((p) => p.id === homeProfile.id)!;
    const updatedCommercial = profiles.find((p) => p.id === gymUser.id)!;

    expect(updatedHome.active_gym_id).not.toBe(commercialGym.id);
    expect(updatedHome.fixed_dumbbells).toBe(false);
    expect(updatedCommercial.active_gym_id).toBe(commercialGym.id);
    expect(updatedCommercial.fixed_dumbbells).toBe(true);

    // Deleting the commercial gym moves its profile back to a remaining gym
    expect(queries.deleteGym(commercialGym.id)).toBe(true);
    const afterDelete = queries.getProfiles().find((p) => p.id === gymUser.id)!;
    expect(afterDelete.active_gym_id).toBeTruthy();
    expect(afterDelete.active_gym_id).not.toBe(commercialGym.id);
  });

  it('uses fixed dumbbell step progression in auditProgression when fixed_dumbbells is enabled', () => {
    const commercialGym = queries.createGym({
      name: 'Audit Ticari Salon',
      preset: 'commercial',
    });
    const profile = queries.createProfile({
      id: 'gym-audit-fixed-db',
      name: 'Fixed DB User',
      active_gym_id: commercialGym.id,
    });
    const dbEx = queries.createExercise({
      title: 'Dambıl Curl',
      equipment: 'dumbbell',
    });
    const routine = queries.createRoutine({
      profile_id: profile.id,
      title: 'Kol',
      exercises: [
        {
          exercise_template_id: dbEx.id,
          sets: [{ type: 'normal', weight_kg: 12.5, rep_range_start: 8, rep_range_end: 10 }],
        },
      ],
    });
    queries.createWorkout({
      profile_id: profile.id,
      routine_id: routine.id,
      title: 'Kol',
      start_time: '2026-03-08T10:00:00.000Z',
      end_time: '2026-03-08T10:45:00.000Z',
      exercises: [
        {
          exercise_template_id: dbEx.id,
          sets: [{ type: 'normal', weight_kg: 12.5, reps: 11, completed: true }],
        },
      ],
    });

    const audit = queries.auditProgression(profile.id);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({
      tag: 'KİLO ARTIR',
      recommended_weight_kg: 15,
      recommended_plate_hint: 'Hazır döküm dambıl (+1 / +2.5 kg adım)',
    });
  });

  it('migrates legacy profiles with null equipment to share the primary home gym', async () => {
    const db = dbModule.getDb();
    const { gymsMigration } = await import('../../src/lib/migrations/20261206_003_gyms');

    // Simulate pre-gym database state
    db.exec('UPDATE profiles SET active_gym_id = NULL');
    db.exec('DELETE FROM gyms');
    db.prepare(
      'UPDATE profiles SET plate_inventory = ?, bar_inventory = NULL, station_presets = NULL WHERE id = ?'
    ).run(JSON.stringify([{ weight_kg: 5, count: 6, bore: 'wide' }]), 'sporcu-1');
    const brother = db
      .prepare('SELECT id FROM profiles WHERE id = ?')
      .get('gym-share-a');
    if (brother) {
      db.prepare(
        'UPDATE profiles SET plate_inventory = NULL, bar_inventory = NULL, station_presets = NULL WHERE id = ?'
      ).run('gym-share-a');
    }

    gymsMigration.up(db);

    const profiles = queries.getProfiles();
    const primary = profiles.find((p) => p.id === 'sporcu-1')!;
    const shared = profiles.find((p) => p.id === 'gym-share-a')!;
    expect(primary.active_gym_id).toBe('home');
    expect(shared.active_gym_id).toBe('home');
    expect(shared.plate_inventory).toEqual([{ weight_kg: 5, count: 6, bore: 'wide' }]);
  });
});
