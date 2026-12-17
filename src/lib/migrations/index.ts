import type { SqliteDatabase } from '../db';
import type { Migration } from './types';
import { backfillWorkoutCaloriesMigration } from './20261203_001_backfill_workout_calories';
import { oauthMigration } from './20261206_001_oauth';
import { gymsMigration } from './20261206_003_gyms';
import { netWorkoutCaloriesMigration } from './20261209_001_backfill_net_workout_calories';
import { routineWeekdaysMigration } from './20261217_001_routine_weekdays';

export type { Migration } from './types';

export const MIGRATIONS: Migration[] = [
  backfillWorkoutCaloriesMigration,
  oauthMigration,
  gymsMigration,
  netWorkoutCaloriesMigration,
  routineWeekdaysMigration,
];

export function runMigrations(db: SqliteDatabase): void {
  db.exec(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       id TEXT PRIMARY KEY,
       applied_at TEXT NOT NULL
     )`
  );

  const appliedRows = db.prepare('SELECT id FROM schema_migrations').all();
  const applied = new Set(appliedRows.map((row) => String(row.id)));
  const markStmt = db.prepare(
    'INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)'
  );

  for (const migration of MIGRATIONS) {
    if (applied.has(migration.id)) continue;

    db.exec('BEGIN IMMEDIATE');
    try {
      migration.up(db);
      markStmt.run(migration.id, new Date().toISOString());
      db.exec('COMMIT');
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // Ignore rollback errors so the migration error is preserved.
      }
      throw err;
    }
  }
}