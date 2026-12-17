import { weekdaysFromTitle } from '../routine-day';
import type { Migration } from './types';

export const routineWeekdaysMigration: Migration = {
  id: '20261217_001_routine_weekdays',
  description: 'Add routines.weekdays and fill it from day names in existing titles',
  up(db) {
    const columns = new Set(db.prepare('PRAGMA table_info(routines)').all().map((c) => String(c.name)));
    if (!columns.has('weekdays')) {
      db.exec("ALTER TABLE routines ADD COLUMN weekdays TEXT NOT NULL DEFAULT '[]'");
    }
    const update = db.prepare('UPDATE routines SET weekdays = ? WHERE id = ?');
    for (const row of db.prepare('SELECT id, title FROM routines').all()) {
      const days = weekdaysFromTitle(String(row.title));
      if (days.length > 0) update.run(JSON.stringify(days), String(row.id));
    }
  },
};
