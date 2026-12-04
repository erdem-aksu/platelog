import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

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