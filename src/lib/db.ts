import fs from 'node:fs';
import path from 'node:path';
import { ensureSeedExercises } from './seed-exercises';
import { runMigrations } from './migrations';
import { t } from './i18n';

export const MAX_ROUTINE_VERSIONS = 30;

// Minimal interface matching Node 24's built-in node:sqlite DatabaseSync
export interface SqliteStatement {
  run(...params: unknown[]): { lastInsertRowid: number | bigint; changes: number | bigint };
  get(...params: unknown[]): Record<string, unknown> | undefined;
  all(...params: unknown[]): Array<Record<string, unknown>>;
}

export interface SqliteDatabase {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatement;
  close(): void;
}

const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;

CREATE TABLE IF NOT EXISTS gyms (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  plate_inventory TEXT,
  bar_inventory TEXT,
  station_presets TEXT,
  fixed_dumbbells INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  avatar_color TEXT NOT NULL DEFAULT '#3b82f6',
  theme TEXT NOT NULL DEFAULT 'light',
  active_gym_id TEXT REFERENCES gyms(id) ON DELETE SET NULL,
  plate_inventory TEXT,
  bar_inventory TEXT,
  station_presets TEXT,
  nutrition_goals TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS exercise_templates (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'weight_reps',
  primary_muscle_group TEXT NOT NULL DEFAULT 'other',
  secondary_muscle_groups TEXT NOT NULL DEFAULT '[]',
  equipment TEXT NOT NULL DEFAULT 'none',
  is_custom INTEGER NOT NULL DEFAULT 0,
  is_archived INTEGER NOT NULL DEFAULT 0,
  thumbnail_url TEXT,
  video_url TEXT,
  description TEXT,
  instructions TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS routines (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS routine_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  exercise_count INTEGER NOT NULL,
  snapshot_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_routine_versions_routine_created
  ON routine_versions(routine_id, created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS routine_exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  exercise_template_id TEXT NOT NULL REFERENCES exercise_templates(id),
  sort_order INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  rest_seconds INTEGER NOT NULL DEFAULT 60,
  superset_id INTEGER
);

CREATE TABLE IF NOT EXISTS routine_sets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  routine_exercise_id INTEGER NOT NULL REFERENCES routine_exercises(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'normal',
  weight_kg REAL,
  reps INTEGER,
  rep_range_start INTEGER,
  rep_range_end INTEGER,
  duration_seconds INTEGER,
  distance_meters REAL,
  custom_metric REAL
);

CREATE TABLE IF NOT EXISTS workouts (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  routine_id TEXT REFERENCES routines(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  calories_burned INTEGER,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS workout_exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workout_id TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  exercise_template_id TEXT NOT NULL REFERENCES exercise_templates(id),
  title TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  superset_id INTEGER
);

CREATE TABLE IF NOT EXISTS workout_sets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workout_exercise_id INTEGER NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'normal',
  weight_kg REAL,
  reps INTEGER,
  duration_seconds INTEGER,
  distance_meters REAL,
  rpe REAL,
  custom_metric REAL,
  completed INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_routines_profile ON routines(profile_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_routine_exercises_routine ON routine_exercises(routine_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_routine_sets_exercise ON routine_sets(routine_exercise_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_workouts_profile_start ON workouts(profile_id, start_time DESC);
CREATE INDEX IF NOT EXISTS idx_workouts_routine ON workouts(routine_id);
CREATE INDEX IF NOT EXISTS idx_workout_exercises_template ON workout_exercises(exercise_template_id);
CREATE INDEX IF NOT EXISTS idx_workout_exercises_workout ON workout_exercises(workout_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_workout_sets_exercise ON workout_sets(workout_exercise_id, sort_order);

CREATE TABLE IF NOT EXISTS body_measurements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date_key TEXT NOT NULL,
  weight_kg REAL NOT NULL,
  body_fat_pct REAL,
  waist_cm REAL,
  notes TEXT,
  measured_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(profile_id, date_key)
);

CREATE TABLE IF NOT EXISTS foods (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  brand TEXT,
  barcode TEXT,
  category TEXT NOT NULL DEFAULT 'other',
  source TEXT NOT NULL DEFAULT 'custom',
  base_unit TEXT NOT NULL DEFAULT 'g',
  calories_per_100 REAL NOT NULL DEFAULT 0,
  protein_per_100 REAL NOT NULL DEFAULT 0,
  carbs_per_100 REAL NOT NULL DEFAULT 0,
  fat_per_100 REAL NOT NULL DEFAULT 0,
  fiber_per_100 REAL NOT NULL DEFAULT 0,
  servings TEXT NOT NULL DEFAULT '[]',
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recipe_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipe_food_id TEXT NOT NULL REFERENCES foods(id) ON DELETE CASCADE,
  ingredient_food_id TEXT REFERENCES foods(id) ON DELETE SET NULL,
  ingredient_name TEXT NOT NULL,
  serving_label TEXT NOT NULL DEFAULT '100 g',
  serving_qty REAL NOT NULL DEFAULT 1,
  grams REAL NOT NULL,
  calories REAL NOT NULL DEFAULT 0,
  protein_g REAL NOT NULL DEFAULT 0,
  carbs_g REAL NOT NULL DEFAULT 0,
  fat_g REAL NOT NULL DEFAULT 0,
  fiber_g REAL NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS nutrition_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date_key TEXT NOT NULL,
  meal_type TEXT NOT NULL DEFAULT 'breakfast',
  food_id TEXT REFERENCES foods(id) ON DELETE SET NULL,
  food_name TEXT NOT NULL,
  brand TEXT,
  serving_label TEXT NOT NULL DEFAULT '100 g',
  serving_qty REAL NOT NULL DEFAULT 1,
  grams REAL NOT NULL DEFAULT 100,
  calories REAL NOT NULL DEFAULT 0,
  protein_g REAL NOT NULL DEFAULT 0,
  carbs_g REAL NOT NULL DEFAULT 0,
  fat_g REAL NOT NULL DEFAULT 0,
  fiber_g REAL NOT NULL DEFAULT 0,
  notes TEXT,
  logged_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hydration_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date_key TEXT NOT NULL,
  amount_ml INTEGER NOT NULL,
  logged_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS calorie_burn_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date_key TEXT NOT NULL,
  title TEXT NOT NULL,
  calories INTEGER NOT NULL,
  duration_minutes INTEGER,
  notes TEXT,
  logged_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_body_measurements_profile_date ON body_measurements(profile_id, date_key DESC);
CREATE INDEX IF NOT EXISTS idx_foods_name ON foods(name);
CREATE INDEX IF NOT EXISTS idx_foods_barcode ON foods(barcode);
CREATE INDEX IF NOT EXISTS idx_recipe_items_recipe ON recipe_items(recipe_food_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_nutrition_logs_profile_date ON nutrition_logs(profile_id, date_key, meal_type);
CREATE INDEX IF NOT EXISTS idx_hydration_logs_profile_date ON hydration_logs(profile_id, date_key);
CREATE INDEX IF NOT EXISTS idx_calorie_burn_logs_profile_date ON calorie_burn_logs(profile_id, date_key);
`;

declare global {
  var __gymDb: SqliteDatabase | undefined;
  var __gymBackupRunning: boolean | undefined;
}

export function getDbPath(): string {
  if (process.env.GYM_DB_PATH) {
    return path.resolve(process.env.GYM_DB_PATH);
  }
  return path.join(process.cwd(), 'data', 'gym.db');
}

export function getBackupDir(): string {
  if (process.env.GYM_BACKUP_DIR) {
    return path.resolve(process.env.GYM_BACKUP_DIR);
  }
  return path.join(path.dirname(getDbPath()), 'backups');
}

export interface DatabaseBackupStatus {
  health: 'missing' | 'healthy' | 'corrupt';
  lastBackupAt: string | null;
  fileName: string | null;
  sizeBytes: number | null;
}

export function getDatabaseBackupStatus(): DatabaseBackupStatus {
  const backupDir = getBackupDir();
  if (!fs.existsSync(backupDir)) {
    return { health: 'missing', lastBackupAt: null, fileName: null, sizeBytes: null };
  }

  const latest = fs
    .readdirSync(backupDir)
    .filter((name) => /^gym-\d{4}-\d{2}-\d{2}\.db$/.test(name))
    .sort((a, b) => b.localeCompare(a))[0];
  if (!latest) {
    return { health: 'missing', lastBackupAt: null, fileName: null, sizeBytes: null };
  }

  const fullPath = path.join(backupDir, latest);
  const stats = fs.statSync(fullPath);
  let health: DatabaseBackupStatus['health'] = 'corrupt';
  let backupDb: SqliteDatabase | undefined;
  try {
    const getBuiltin = (process as unknown as {
      getBuiltinModule?: (
        id: string
      ) => {
        DatabaseSync: new (filename: string, options?: { readOnly?: boolean }) => SqliteDatabase;
      };
    }).getBuiltinModule;
    const sqliteMod = getBuiltin?.('node:sqlite');
    if (!sqliteMod?.DatabaseSync) throw new Error(t('node:sqlite modülü yüklenemedi.'));
    backupDb = new sqliteMod.DatabaseSync(fullPath, { readOnly: true });
    const result = backupDb.prepare('PRAGMA quick_check').get();
    health = result && Object.values(result)[0] === 'ok' ? 'healthy' : 'corrupt';
  } catch (err) {
    console.error('[PlateLog Backup] Son yedek doğrulanamadı:', err);
  } finally {
    backupDb?.close();
  }

  return {
    health,
    lastBackupAt: stats.mtime.toISOString(),
    fileName: latest,
    sizeBytes: stats.size,
  };
}

function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function initSchema(db: SqliteDatabase): void {
  db.exec(SCHEMA_SQL);
  const pCols = db.prepare('PRAGMA table_info(profiles)').all();
  const pColNames = new Set(pCols.map((c) => String(c.name)));
  if (!pColNames.has('theme')) {
    db.exec("ALTER TABLE profiles ADD COLUMN theme TEXT NOT NULL DEFAULT 'light'");
  }
  if (!pColNames.has('active_gym_id')) {
    db.exec('ALTER TABLE profiles ADD COLUMN active_gym_id TEXT REFERENCES gyms(id) ON DELETE SET NULL');
  }
  if (!pColNames.has('plate_inventory')) {
    db.exec('ALTER TABLE profiles ADD COLUMN plate_inventory TEXT');
  }
  if (!pColNames.has('bar_inventory')) {
    db.exec('ALTER TABLE profiles ADD COLUMN bar_inventory TEXT');
  }
  if (!pColNames.has('station_presets')) {
    db.exec('ALTER TABLE profiles ADD COLUMN station_presets TEXT');
  }
  if (!pColNames.has('nutrition_goals')) {
    db.exec('ALTER TABLE profiles ADD COLUMN nutrition_goals TEXT');
  }
  const cols = db.prepare('PRAGMA table_info(exercise_templates)').all();
  const colNames = new Set(cols.map((c) => String(c.name)));
  if (!colNames.has('video_url')) {
    db.exec('ALTER TABLE exercise_templates ADD COLUMN video_url TEXT');
  }
  if (!colNames.has('is_archived')) {
    db.exec('ALTER TABLE exercise_templates ADD COLUMN is_archived INTEGER NOT NULL DEFAULT 0');
  }
  const wCols = db.prepare('PRAGMA table_info(workouts)').all();
  const wColNames = new Set(wCols.map((c) => String(c.name)));
  if (!wColNames.has('calories_burned')) {
    db.exec('ALTER TABLE workouts ADD COLUMN calories_burned INTEGER');
  }
  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM profiles').get();
  const count = Number(countRow?.cnt ?? 0);
  if (count === 0) {
    const now = new Date().toISOString();
    const insertProfile = db.prepare(
      'INSERT OR IGNORE INTO profiles (id, name, avatar_color, created_at) VALUES (?, ?, ?, ?)'
    );
    insertProfile.run('sporcu-1', t('Sporcu 1'), '#3b82f6', now);
  }
  ensureSeedExercises(db);
  runMigrations(db);
  const gymCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM gyms').get();
  if (Number(gymCountRow?.cnt ?? 0) === 0) {
    db.prepare(
      `INSERT OR IGNORE INTO gyms (id, name, fixed_dumbbells, created_at)
       VALUES (?, ?, 0, ?)`
    ).run('home', 'Ev Salonu', new Date().toISOString());
  }
  const fallbackGymRow = db.prepare('SELECT id FROM gyms ORDER BY created_at ASC LIMIT 1').get();
  if (fallbackGymRow?.id) {
    db.prepare(
      `UPDATE profiles SET active_gym_id = ?
       WHERE active_gym_id IS NULL OR active_gym_id NOT IN (SELECT id FROM gyms)`
    ).run(String(fallbackGymRow.id));
  }
  const routineVersionColumns = new Set(
    db.prepare('PRAGMA table_info(routine_versions)').all().map((column) => String(column.name))
  );
  if (!routineVersionColumns.has('version_number')) {
    db.exec('ALTER TABLE routine_versions ADD COLUMN version_number INTEGER NOT NULL DEFAULT 0');
    db.exec(
      `WITH ranked AS (
         SELECT id, ROW_NUMBER() OVER (
           PARTITION BY routine_id
           ORDER BY created_at ASC, id ASC
         ) AS version_number
         FROM routine_versions
       )
       UPDATE routine_versions
       SET version_number = (
         SELECT ranked.version_number
         FROM ranked
         WHERE ranked.id = routine_versions.id
       )`
    );
  }
  db.exec(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_routine_versions_routine_number
     ON routine_versions(routine_id, version_number)`
  );
  db.prepare(
    `DELETE FROM routine_versions
     WHERE id IN (
       SELECT id
       FROM (
         SELECT id, ROW_NUMBER() OVER (
           PARTITION BY routine_id
           ORDER BY version_number DESC, id DESC
         ) AS version_rank
         FROM routine_versions
       )
       WHERE version_rank > ?
     )`
  ).run(MAX_ROUTINE_VERSIONS);
}

function runDatabaseBackup(
  db: SqliteDatabase,
  options?: { force?: boolean }
): string | null {
  if (globalThis.__gymBackupRunning) return null;
  globalThis.__gymBackupRunning = true;

  let tmpPath: string | null = null;
  try {
    const backupDir = getBackupDir();
    fs.mkdirSync(backupDir, { recursive: true });

    const dateKey = getLocalDateKey();
    const targetPath = path.join(backupDir, `gym-${dateKey}.db`);
    if (!options?.force && fs.existsSync(targetPath)) {
      return targetPath;
    }

    tmpPath = path.join(backupDir, `gym-${dateKey}.tmp-${process.pid}-${Date.now()}.db`);
    const escapedPath = tmpPath.replace(/\\/g, '/').replace(/'/g, "''");
    db.exec(`VACUUM INTO '${escapedPath}'`);

    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
    fs.renameSync(tmpPath, targetPath);
    tmpPath = null;

    const retention = Math.max(1, Number(process.env.GYM_BACKUP_RETENTION) || 30);
    const backupFiles = fs
      .readdirSync(backupDir)
      .filter((name) => /^gym-\d{4}-\d{2}-\d{2}\.db$/.test(name))
      .sort((a, b) => b.localeCompare(a));

    for (const stale of backupFiles.slice(retention)) {
      try {
        fs.unlinkSync(path.join(backupDir, stale));
      } catch {
        // ignore stale cleanup error
      }
    }

    return targetPath;
  } catch (err) {
    console.error('[PlateLog Backup] Yedekleme başarısız:', err);
    if (tmpPath && fs.existsSync(tmpPath)) {
      try {
        fs.unlinkSync(tmpPath);
      } catch {
        // ignore temp cleanup error
      }
    }
    return null;
  } finally {
    globalThis.__gymBackupRunning = false;
  }
}

export function backupDatabase(options?: { force?: boolean }): string | null {
  return runDatabaseBackup(getDb(), options);
}

export function getDb(): SqliteDatabase {
  if (globalThis.__gymDb) {
    return globalThis.__gymDb;
  }

  const dbPath = getDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const getBuiltin = (process as unknown as {
    getBuiltinModule?: (id: string) => { DatabaseSync: new (filename: string) => SqliteDatabase };
  }).getBuiltinModule;
  const sqliteMod = getBuiltin?.('node:sqlite');
  if (!sqliteMod?.DatabaseSync) {
    throw new Error(t('node:sqlite modülü yüklenemedi (Node.js 22.5+ / 24 gerekli).'));
  }
  const { DatabaseSync } = sqliteMod;

  const db = new DatabaseSync(dbPath);
  initSchema(db);
  globalThis.__gymDb = db;
  runDatabaseBackup(db, { force: false });
  return db;
}

export function withTransaction<T>(db: SqliteDatabase, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    throw err;
  }
}
