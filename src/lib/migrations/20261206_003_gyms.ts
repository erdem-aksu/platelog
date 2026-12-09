import type { Migration } from './types';

export const gymsMigration: Migration = {
  id: '20261206_003_gyms',
  description: 'Extract shared gyms/equipment inventory from profiles',
  up(db) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS gyms (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        plate_inventory TEXT,
        bar_inventory TEXT,
        station_presets TEXT,
        fixed_dumbbells INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
    `);

    const pCols = db.prepare('PRAGMA table_info(profiles)').all();
    const pColNames = new Set(pCols.map((c) => String(c.name)));
    if (!pColNames.has('active_gym_id')) {
      db.exec('ALTER TABLE profiles ADD COLUMN active_gym_id TEXT REFERENCES gyms(id) ON DELETE SET NULL');
    }

    const gymCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM gyms').get();
    if (Number(gymCountRow?.cnt ?? 0) === 0) {
      const profiles = db
        .prepare(
          'SELECT id, name, plate_inventory, bar_inventory, station_presets, active_gym_id, created_at FROM profiles ORDER BY created_at ASC'
        )
        .all();
      const now = new Date().toISOString();
      const primaryProfile =
        profiles.find(
          (p) =>
            (p.plate_inventory !== null && p.plate_inventory !== '') ||
            (p.bar_inventory !== null && p.bar_inventory !== '') ||
            (p.station_presets !== null && p.station_presets !== '')
        ) ?? profiles[0];

      const homePlates =
        primaryProfile?.plate_inventory !== null && primaryProfile?.plate_inventory !== undefined
          ? String(primaryProfile.plate_inventory)
          : null;
      const homeBars =
        primaryProfile?.bar_inventory !== null && primaryProfile?.bar_inventory !== undefined
          ? String(primaryProfile.bar_inventory)
          : null;
      const homeStations =
        primaryProfile?.station_presets !== null && primaryProfile?.station_presets !== undefined
          ? String(primaryProfile.station_presets)
          : null;
      const homeCreatedAt = primaryProfile?.created_at ? String(primaryProfile.created_at) : now;

      db.prepare(
        `INSERT INTO gyms (id, name, plate_inventory, bar_inventory, station_presets, fixed_dumbbells, created_at)
         VALUES (?, ?, ?, ?, ?, 0, ?)`
      ).run('home', 'Ev Salonu', homePlates, homeBars, homeStations, homeCreatedAt);

      const insertGym = db.prepare(
        `INSERT OR IGNORE INTO gyms (id, name, plate_inventory, bar_inventory, station_presets, fixed_dumbbells, created_at)
         VALUES (?, ?, ?, ?, ?, 0, ?)`
      );
      const linkProfile = db.prepare('UPDATE profiles SET active_gym_id = ? WHERE id = ?');

      for (const p of profiles) {
        if (p.active_gym_id) continue;
        const pPlates =
          p.plate_inventory !== null && p.plate_inventory !== undefined && p.plate_inventory !== ''
            ? String(p.plate_inventory)
            : null;
        const pBars =
          p.bar_inventory !== null && p.bar_inventory !== undefined && p.bar_inventory !== ''
            ? String(p.bar_inventory)
            : null;
        const pStations =
          p.station_presets !== null && p.station_presets !== undefined && p.station_presets !== ''
            ? String(p.station_presets)
            : null;

        const hasOwnEquipment = pPlates !== null || pBars !== null || pStations !== null;
        const matchesHome =
          !hasOwnEquipment ||
          (pPlates === homePlates && pBars === homeBars && pStations === homeStations);

        if (matchesHome) {
          linkProfile.run('home', String(p.id));
        } else {
          const gymId = `${String(p.id)}-gym`;
          insertGym.run(
            gymId,
            `${String(p.name)} Salonu`,
            pPlates,
            pBars,
            pStations,
            p.created_at ? String(p.created_at) : now
          );
          linkProfile.run(gymId, String(p.id));
        }
      }
    }
  },
};
