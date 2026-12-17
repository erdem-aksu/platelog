import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { getDb, getDbPath, MAX_ROUTINE_VERSIONS, withTransaction } from './db';
import { normalizeWeekdays, parseWeekdays, weekdaysFromTitle } from './routine-day';
import {
  COMMERCIAL_BAR_INVENTORY,
  COMMERCIAL_PLATE_INVENTORY,
  COMMERCIAL_STATION_PRESETS,
  DEFAULT_BAR_INVENTORY,
  DEFAULT_PLATE_INVENTORY,
  DEFAULT_STATION_PRESETS,
  inferBarId,
  isDumbbellBar,
  normalizeBarInventory,
  normalizePlateInventory,
  normalizeStationPresets,
  parseBarInventory,
  parsePlateInventory,
  parseStationPresets,
  recommendNextWeight,
} from './plates';
import {
  DEFAULT_NUTRITION_GOALS,
  normalizeNutritionGoals,
  parseNutritionGoals,
} from './nutrition';
import { importNutritionBackupDataInTx } from './nutrition-queries';
import type {
  AuditItem,
  BarInventoryItem,
  CalendarWorkoutItem,
  ExercisePR,
  ExerciseSessionPoint,
  ExerciseStats,
  ExerciseTemplate,
  Gym,
  HeatmapWorkoutExerciseItem,
  NutritionGoals,
  PlateInventoryItem,
  Profile,
  ProfileStatsResponse,
  Routine,
  RoutineExercise,
  RoutineSet,
  SetType,
  StationPreset,
  ThemeMode,
  WeeklyStatBucket,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from './types';
import { msg, t, localeTag } from './i18n';

function parseJsonArray(raw: unknown): string[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function mapExerciseRow(row: Record<string, unknown>): ExerciseTemplate {
  return {
    id: String(row.id),
    title: String(row.title),
    type: String(row.type ?? 'weight_reps'),
    primary_muscle_group: String(row.primary_muscle_group ?? 'other'),
    secondary_muscle_groups: parseJsonArray(row.secondary_muscle_groups),
    equipment: String(row.equipment ?? 'none'),
    is_custom: Number(row.is_custom ?? 0) === 1,
    is_archived: Number(row.is_archived ?? 0) === 1,
    thumbnail_url: row.thumbnail_url ? String(row.thumbnail_url) : null,
    video_url: row.video_url ? String(row.video_url) : null,
    description: row.description ? String(row.description) : null,
    instructions: parseJsonArray(row.instructions),
    created_at: String(row.created_at),
  };
}

// ---------------- Gyms (Shared Equipment) ----------------

function mapGymRow(row: Record<string, unknown>): Gym {
  return {
    id: String(row.id),
    name: String(row.name),
    plate_inventory: parsePlateInventory(row.plate_inventory),
    bar_inventory: parseBarInventory(row.bar_inventory),
    station_presets: parseStationPresets(row.station_presets),
    fixed_dumbbells: Number(row.fixed_dumbbells ?? 0) === 1,
    created_at: String(row.created_at),
  };
}

function ensureDefaultGymId(db: ReturnType<typeof getDb>): string {
  const existing = db.prepare('SELECT id FROM gyms ORDER BY created_at ASC LIMIT 1').get();
  if (existing?.id) return String(existing.id);

  const now = new Date().toISOString();
  db.prepare(
    `INSERT OR IGNORE INTO gyms (id, name, plate_inventory, bar_inventory, station_presets, fixed_dumbbells, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`
  ).run(
    'home',
    'Ev Salonu',
    JSON.stringify(DEFAULT_PLATE_INVENTORY),
    JSON.stringify(DEFAULT_BAR_INVENTORY),
    JSON.stringify(DEFAULT_STATION_PRESETS),
    now
  );
  return 'home';
}

export function listGyms(): Gym[] {
  const db = getDb();
  ensureDefaultGymId(db);
  const rows = db
    .prepare(
      'SELECT id, name, plate_inventory, bar_inventory, station_presets, fixed_dumbbells, created_at FROM gyms ORDER BY created_at ASC'
    )
    .all();
  return rows.map(mapGymRow);
}

export function getGym(id: string): Gym | null {
  const db = getDb();
  const row = db
    .prepare(
      'SELECT id, name, plate_inventory, bar_inventory, station_presets, fixed_dumbbells, created_at FROM gyms WHERE id = ?'
    )
    .get(id);
  return row ? mapGymRow(row) : null;
}

export function createGym(input: {
  id?: string;
  name: string;
  preset?: 'home' | 'commercial';
  copy_from_gym_id?: string;
  plate_inventory?: PlateInventoryItem[];
  bar_inventory?: BarInventoryItem[];
  station_presets?: StationPreset[];
  fixed_dumbbells?: boolean;
}): Gym {
  const db = getDb();
  const name = input.name.trim();
  if (!name) {
    throw new Error(t('Salon adı zorunludur.'));
  }
  const sourceGym = input.copy_from_gym_id?.trim() ? getGym(input.copy_from_gym_id.trim()) : null;
  if (input.copy_from_gym_id?.trim() && !sourceGym) {
    throw new Error(t('Kaynak salon bulunamadı: {id}', { id: input.copy_from_gym_id.trim() }));
  }

  const baseSlug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'salon';
  let id = input.id?.trim() || `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;
  if (db.prepare('SELECT 1 FROM gyms WHERE id = ?').get(id)) {
    id = `${baseSlug}-${crypto.randomBytes(3).toString('hex')}`;
  }

  const isCommercial = input.preset === 'commercial';
  const defaultPlates = sourceGym
    ? sourceGym.plate_inventory
    : isCommercial
      ? COMMERCIAL_PLATE_INVENTORY
      : DEFAULT_PLATE_INVENTORY;
  const defaultBars = sourceGym
    ? sourceGym.bar_inventory
    : isCommercial
      ? COMMERCIAL_BAR_INVENTORY
      : DEFAULT_BAR_INVENTORY;
  const defaultStations = sourceGym
    ? sourceGym.station_presets
    : isCommercial
      ? COMMERCIAL_STATION_PRESETS
      : DEFAULT_STATION_PRESETS;

  const plateInventory =
    input.plate_inventory !== undefined
      ? normalizePlateInventory(input.plate_inventory)
      : defaultPlates.map((item) => ({ ...item }));
  const normalizedBars =
    input.bar_inventory !== undefined ? normalizeBarInventory(input.bar_inventory) : [];
  const barInventory =
    normalizedBars.length > 0 ? normalizedBars : defaultBars.map((item) => ({ ...item }));
  const stationPresets =
    input.station_presets !== undefined
      ? normalizeStationPresets(input.station_presets)
      : defaultStations.map((item) => ({
          ...item,
          plates_per_side: [...item.plates_per_side],
        }));
  const fixedDumbbells =
    input.fixed_dumbbells !== undefined
      ? Boolean(input.fixed_dumbbells)
      : sourceGym
        ? sourceGym.fixed_dumbbells
        : isCommercial;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO gyms (id, name, plate_inventory, bar_inventory, station_presets, fixed_dumbbells, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    name,
    JSON.stringify(plateInventory),
    JSON.stringify(barInventory),
    JSON.stringify(stationPresets),
    fixedDumbbells ? 1 : 0,
    now
  );

  return {
    id,
    name,
    plate_inventory: plateInventory,
    bar_inventory: barInventory,
    station_presets: stationPresets,
    fixed_dumbbells: fixedDumbbells,
    created_at: now,
  };
}

export function updateGym(
  id: string,
  input: {
    name?: string;
    plate_inventory?: PlateInventoryItem[];
    bar_inventory?: BarInventoryItem[];
    station_presets?: StationPreset[];
    fixed_dumbbells?: boolean;
  }
): Gym | null {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM gyms WHERE id = ?').get(id);
  if (!existing) return null;

  const name =
    input.name !== undefined && input.name.trim() ? input.name.trim() : String(existing.name);
  const plateInventory =
    input.plate_inventory !== undefined
      ? normalizePlateInventory(input.plate_inventory)
      : parsePlateInventory(existing.plate_inventory);
  const plateJson =
    input.plate_inventory !== undefined
      ? JSON.stringify(plateInventory)
      : existing.plate_inventory !== null && existing.plate_inventory !== undefined
        ? String(existing.plate_inventory)
        : null;
  const normalizedBars =
    input.bar_inventory !== undefined ? normalizeBarInventory(input.bar_inventory) : [];
  const barInventory =
    input.bar_inventory !== undefined
      ? normalizedBars.length > 0
        ? normalizedBars
        : DEFAULT_BAR_INVENTORY.map((item) => ({ ...item }))
      : parseBarInventory(existing.bar_inventory);
  const barJson =
    input.bar_inventory !== undefined
      ? JSON.stringify(barInventory)
      : existing.bar_inventory !== null && existing.bar_inventory !== undefined
        ? String(existing.bar_inventory)
        : null;
  const stationPresets =
    input.station_presets !== undefined
      ? normalizeStationPresets(input.station_presets)
      : parseStationPresets(existing.station_presets);
  const stationJson =
    input.station_presets !== undefined
      ? JSON.stringify(stationPresets)
      : existing.station_presets !== null && existing.station_presets !== undefined
        ? String(existing.station_presets)
        : null;
  const fixedDumbbells =
    input.fixed_dumbbells !== undefined
      ? Boolean(input.fixed_dumbbells)
      : Number(existing.fixed_dumbbells ?? 0) === 1;

  db.prepare(
    `UPDATE gyms
     SET name = ?, plate_inventory = ?, bar_inventory = ?, station_presets = ?, fixed_dumbbells = ?
     WHERE id = ?`
  ).run(name, plateJson, barJson, stationJson, fixedDumbbells ? 1 : 0, id);

  return {
    id,
    name,
    plate_inventory: plateInventory,
    bar_inventory: barInventory,
    station_presets: stationPresets,
    fixed_dumbbells: fixedDumbbells,
    created_at: String(existing.created_at),
  };
}

export function deleteGym(id: string): boolean {
  const db = getDb();
  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM gyms').get();
  if (Number(countRow?.cnt ?? 0) <= 1) {
    throw new Error(t('En az bir salon/alan bulunmalıdır.'));
  }
  const existing = db.prepare('SELECT id FROM gyms WHERE id = ?').get(id);
  if (!existing) return false;

  const fallback = db
    .prepare('SELECT id FROM gyms WHERE id != ? ORDER BY created_at ASC LIMIT 1')
    .get(id);
  if (fallback?.id) {
    db.prepare('UPDATE profiles SET active_gym_id = ? WHERE active_gym_id = ?').run(
      String(fallback.id),
      id
    );
  }
  const res = db.prepare('DELETE FROM gyms WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

// ---------------- Profiles ----------------

export function getProfiles(): Profile[] {
  const db = getDb();
  const defaultGymId = ensureDefaultGymId(db);
  const defaultGym = getGym(defaultGymId)!;
  const rows = db
    .prepare(
      `SELECT p.id, p.name, p.avatar_color, p.theme, p.active_gym_id, p.nutrition_goals, p.created_at,
              g.id AS gym_id, g.plate_inventory AS gym_plates, g.bar_inventory AS gym_bars,
              g.station_presets AS gym_stations, g.fixed_dumbbells AS gym_fixed_dumbbells
       FROM profiles p
       LEFT JOIN gyms g ON g.id = p.active_gym_id
       ORDER BY p.created_at ASC`
    )
    .all();

  return rows.map((r) => {
    const hasGym = Boolean(r.gym_id);
    return {
      id: String(r.id),
      name: String(r.name),
      avatar_color: String(r.avatar_color),
      theme: r.theme === 'dark' ? 'dark' : 'light',
      active_gym_id: hasGym ? String(r.gym_id) : defaultGym.id,
      plate_inventory: hasGym
        ? parsePlateInventory(r.gym_plates)
        : defaultGym.plate_inventory,
      bar_inventory: hasGym
        ? parseBarInventory(r.gym_bars)
        : defaultGym.bar_inventory,
      station_presets: hasGym
        ? parseStationPresets(r.gym_stations)
        : defaultGym.station_presets,
      fixed_dumbbells: hasGym
        ? Number(r.gym_fixed_dumbbells ?? 0) === 1
        : defaultGym.fixed_dumbbells,
      nutrition_goals: parseNutritionGoals(r.nutrition_goals),
      created_at: String(r.created_at),
    };
  });
}

export function createProfile(input: {
  id?: string;
  name: string;
  avatar_color?: string;
  theme?: ThemeMode;
  active_gym_id?: string;
  plate_inventory?: PlateInventoryItem[];
  bar_inventory?: BarInventoryItem[];
  station_presets?: StationPreset[];
  fixed_dumbbells?: boolean;
  nutrition_goals?: NutritionGoals;
}): Profile {
  const db = getDb();
  const baseSlug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'profil';
  const id = input.id?.trim() || `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;
  const color = input.avatar_color || '#8b5cf6';
  const theme: ThemeMode = input.theme === 'dark' ? 'dark' : 'light';
  const nutritionGoals = input.nutrition_goals
    ? normalizeNutritionGoals(input.nutrition_goals)
    : { ...DEFAULT_NUTRITION_GOALS };
  const now = new Date().toISOString();

  let activeGymId: string;
  if (input.active_gym_id?.trim()) {
    const requested = getGym(input.active_gym_id.trim());
    if (!requested) {
      throw new Error(t('Salon bulunamadı: {id}', { id: input.active_gym_id.trim() }));
    }
    activeGymId = requested.id;
  } else if (
    input.plate_inventory !== undefined ||
    input.bar_inventory !== undefined ||
    input.station_presets !== undefined ||
    input.fixed_dumbbells !== undefined
  ) {
    const createdGym = createGym({
      id: `${id}-gym`,
      name: t('{name} Salonu', { name: input.name.trim() }),
      plate_inventory: input.plate_inventory,
      bar_inventory: input.bar_inventory,
      station_presets: input.station_presets,
      fixed_dumbbells: input.fixed_dumbbells,
    });
    activeGymId = createdGym.id;
  } else {
    activeGymId = ensureDefaultGymId(db);
  }

  const gym = getGym(activeGymId)!;
  db.prepare(
    'INSERT INTO profiles (id, name, avatar_color, theme, active_gym_id, plate_inventory, bar_inventory, station_presets, nutrition_goals, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    id,
    input.name.trim(),
    color,
    theme,
    gym.id,
    JSON.stringify(gym.plate_inventory),
    JSON.stringify(gym.bar_inventory),
    JSON.stringify(gym.station_presets),
    JSON.stringify(nutritionGoals),
    now
  );
  return {
    id,
    name: input.name.trim(),
    avatar_color: color,
    theme,
    active_gym_id: gym.id,
    plate_inventory: gym.plate_inventory,
    bar_inventory: gym.bar_inventory,
    station_presets: gym.station_presets,
    fixed_dumbbells: gym.fixed_dumbbells,
    nutrition_goals: nutritionGoals,
    created_at: now,
  };
}

export function updateProfile(
  id: string,
  input: {
    name?: string;
    avatar_color?: string;
    theme?: ThemeMode;
    active_gym_id?: string;
    plate_inventory?: PlateInventoryItem[];
    bar_inventory?: BarInventoryItem[];
    station_presets?: StationPreset[];
    fixed_dumbbells?: boolean;
    nutrition_goals?: NutritionGoals;
  }
): Profile | null {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM profiles WHERE id = ?').get(id);
  if (!existing) return null;
  const name = input.name !== undefined ? input.name.trim() : String(existing.name);
  const color = input.avatar_color ?? String(existing.avatar_color);
  const theme: ThemeMode =
    input.theme === 'light' || input.theme === 'dark'
      ? input.theme
      : existing.theme === 'dark'
        ? 'dark'
        : 'light';

  let activeGymId = existing.active_gym_id ? String(existing.active_gym_id) : ensureDefaultGymId(db);
  if (input.active_gym_id !== undefined) {
    const requested = getGym(input.active_gym_id.trim());
    if (!requested) {
      throw new Error(t('Salon bulunamadı: {id}', { id: input.active_gym_id.trim() }));
    }
    activeGymId = requested.id;
  } else if (!getGym(activeGymId)) {
    activeGymId = ensureDefaultGymId(db);
  }

  if (
    input.plate_inventory !== undefined ||
    input.bar_inventory !== undefined ||
    input.station_presets !== undefined ||
    input.fixed_dumbbells !== undefined
  ) {
    updateGym(activeGymId, {
      plate_inventory: input.plate_inventory,
      bar_inventory: input.bar_inventory,
      station_presets: input.station_presets,
      fixed_dumbbells: input.fixed_dumbbells,
    });
  }

  const gym = getGym(activeGymId)!;
  const nutritionGoals =
    input.nutrition_goals !== undefined
      ? normalizeNutritionGoals(input.nutrition_goals)
      : parseNutritionGoals(existing.nutrition_goals);
  const nutritionGoalsJson =
    input.nutrition_goals !== undefined
      ? JSON.stringify(nutritionGoals)
      : existing.nutrition_goals !== null && existing.nutrition_goals !== undefined
        ? String(existing.nutrition_goals)
        : null;
  db.prepare(
    'UPDATE profiles SET name = ?, avatar_color = ?, theme = ?, active_gym_id = ?, nutrition_goals = ? WHERE id = ?'
  ).run(name, color, theme, activeGymId, nutritionGoalsJson, id);
  return {
    id,
    name,
    avatar_color: color,
    theme,
    active_gym_id: gym.id,
    plate_inventory: gym.plate_inventory,
    bar_inventory: gym.bar_inventory,
    station_presets: gym.station_presets,
    fixed_dumbbells: gym.fixed_dumbbells,
    nutrition_goals: nutritionGoals,
    created_at: String(existing.created_at),
  };
}

export function resolveProfileId(requestedId?: string | null): string {
  const trimmed = requestedId?.trim();
  if (trimmed) return trimmed;
  const db = getDb();
  const row = db
    .prepare('SELECT id FROM profiles ORDER BY created_at ASC LIMIT 1')
    .get();
  return row?.id ? String(row.id) : '';
}

export function deleteProfile(id: string): boolean {
  const db = getDb();
  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM profiles').get();
  if (Number(countRow?.cnt ?? 0) <= 1) {
    throw new Error(t('En az bir profil bulunmalıdır.'));
  }
  const res = db.prepare('DELETE FROM profiles WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

// ---------------- Exercises ----------------

export function listExercises(filters?: {
  q?: string;
  muscle?: string;
  equipment?: string;
  custom?: boolean;
  includeArchived?: boolean;
  limit?: number;
}): ExerciseTemplate[] {
  const db = getDb();
  const where: string[] = [];
  const params: unknown[] = [];

  if (!filters?.includeArchived) {
    where.push('COALESCE(is_archived, 0) = 0');
  }

  if (filters?.q?.trim()) {
    const tokens = filters.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    for (const token of tokens) {
      where.push('LOWER(title) LIKE ?');
      params.push(`%${token}%`);
    }
  }
  if (filters?.muscle && filters.muscle !== 'all') {
    where.push('(primary_muscle_group = ? OR secondary_muscle_groups LIKE ?)');
    params.push(filters.muscle, `%"${filters.muscle}"%`);
  }
  if (filters?.equipment && filters.equipment !== 'all') {
    where.push('equipment = ?');
    params.push(filters.equipment);
  }
  if (filters?.custom !== undefined) {
    where.push('is_custom = ?');
    params.push(filters.custom ? 1 : 0);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const limitSql = filters?.limit ? `LIMIT ${Math.min(Math.max(1, Number(filters.limit)), 1000)}` : '';
  const rows = db
    .prepare(`SELECT * FROM exercise_templates ${whereSql} ORDER BY is_custom DESC, title ASC ${limitSql}`)
    .all(...params);
  return rows.map(mapExerciseRow);
}

export function getExercise(id: string): ExerciseTemplate | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM exercise_templates WHERE id = ?').get(id);
  return row ? mapExerciseRow(row) : null;
}

export function getExerciseHistory(
  exerciseTemplateId: string,
  profileId: string,
  limit = 15
): Array<{
  workout_id: string;
  workout_title: string;
  start_time: string;
  notes: string | null;
  sets: WorkoutSet[];
}> {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT we.id AS we_id, we.notes, w.id AS workout_id, w.title AS workout_title, w.start_time
       FROM workout_exercises we
       JOIN workouts w ON w.id = we.workout_id
       WHERE we.exercise_template_id = ? AND w.profile_id = ?
       ORDER BY w.start_time DESC
       LIMIT ?`
    )
    .all(exerciseTemplateId, profileId, limit);

  const getSets = db.prepare(
    'SELECT * FROM workout_sets WHERE workout_exercise_id = ? ORDER BY sort_order ASC'
  );

  return rows.map((r) => {
    const setsRows = getSets.all(Number(r.we_id));
    return {
      workout_id: String(r.workout_id),
      workout_title: String(r.workout_title),
      start_time: String(r.start_time),
      notes: r.notes ? String(r.notes) : null,
      sets: setsRows.map((s) => ({
        id: Number(s.id),
        sort_order: Number(s.sort_order),
        type: String(s.type) as SetType,
        weight_kg: s.weight_kg !== null ? Number(s.weight_kg) : null,
        reps: s.reps !== null ? Number(s.reps) : null,
        duration_seconds: s.duration_seconds !== null ? Number(s.duration_seconds) : null,
        distance_meters: s.distance_meters !== null ? Number(s.distance_meters) : null,
        rpe: s.rpe !== null ? Number(s.rpe) : null,
        custom_metric: s.custom_metric !== null ? Number(s.custom_metric) : null,
        completed: Number(s.completed ?? 1) === 1,
      })),
    };
  });
}

export function createExercise(input: {
  id?: string;
  title: string;
  type?: string;
  primary_muscle_group?: string;
  secondary_muscle_groups?: string[];
  equipment?: string;
  description?: string | null;
  instructions?: string[];
  thumbnail_url?: string | null;
  video_url?: string | null;
}): ExerciseTemplate {
  const db = getDb();
  const id = input.id?.trim() || `custom-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO exercise_templates
      (id, title, type, primary_muscle_group, secondary_muscle_groups, equipment, is_custom, thumbnail_url, video_url, description, instructions, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.title.trim(),
    input.type || 'weight_reps',
    input.primary_muscle_group || 'other',
    JSON.stringify(input.secondary_muscle_groups ?? []),
    input.equipment || 'other',
    input.thumbnail_url ?? null,
    input.video_url ?? null,
    input.description ?? null,
    JSON.stringify(input.instructions ?? []),
    now
  );
  return getExercise(id)!;
}

function removeManagedUpload(url: string | null): void {
  if (!url?.startsWith('/api/uploads/')) return;
  const filename = url.replace('/api/uploads/', '');
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return;
  const fullPath = path.join(path.dirname(getDbPath()), 'uploads', filename);
  if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
}

export function updateExercise(
  id: string,
  input: {
    title?: string;
    type?: string;
    primary_muscle_group?: string;
    secondary_muscle_groups?: string[];
    equipment?: string;
    description?: string | null;
    instructions?: string[];
    thumbnail_url?: string | null;
    video_url?: string | null;
    is_archived?: boolean;
  }
): ExerciseTemplate | null {
  const db = getDb();
  const existing = getExercise(id);
  if (!existing) return null;
  const nextThumbnailUrl =
    input.thumbnail_url !== undefined ? input.thumbnail_url : existing.thumbnail_url;
  const nextVideoUrl = input.video_url !== undefined ? input.video_url : existing.video_url;

  db.prepare(
    `UPDATE exercise_templates
     SET title = ?, type = ?, primary_muscle_group = ?, secondary_muscle_groups = ?, equipment = ?, description = ?, instructions = ?, thumbnail_url = ?, video_url = ?, is_archived = ?
     WHERE id = ?`
  ).run(
    input.title !== undefined ? input.title.trim() : existing.title,
    input.type ?? existing.type,
    input.primary_muscle_group ?? existing.primary_muscle_group,
    JSON.stringify(input.secondary_muscle_groups ?? existing.secondary_muscle_groups),
    input.equipment ?? existing.equipment,
    input.description !== undefined ? input.description : existing.description,
    JSON.stringify(input.instructions ?? existing.instructions),
    nextThumbnailUrl,
    nextVideoUrl,
    input.is_archived !== undefined ? (input.is_archived ? 1 : 0) : (existing.is_archived ? 1 : 0),
    id
  );
  if (existing.thumbnail_url !== nextThumbnailUrl) {
    try {
      removeManagedUpload(existing.thumbnail_url);
    } catch (err) {
      console.error('[PlateLog Upload] Eski görsel silinemedi:', err);
    }
  }
  if (existing.video_url !== nextVideoUrl) {
    try {
      removeManagedUpload(existing.video_url);
    } catch (err) {
      console.error('[PlateLog Upload] Eski video silinemedi:', err);
    }
  }
  return getExercise(id);
}

export function deleteExercise(id: string): boolean {
  const db = getDb();
  const existing = getExercise(id);
  if (!existing) return false;
  if (!existing.is_custom) {
    throw new Error(t('Yalnızca özel hareketler silinebilir.'));
  }
  const inRoutine = db
    .prepare('SELECT 1 FROM routine_exercises WHERE exercise_template_id = ? LIMIT 1')
    .get(id);
  const inWorkout = db
    .prepare('SELECT 1 FROM workout_exercises WHERE exercise_template_id = ? LIMIT 1')
    .get(id);
  if (inRoutine || inWorkout) {
    throw new Error(
      t('Bu özel hareket bir rutinde veya geçmiş antrenmanda kullanıldığı için silinemez.')
    );
  }
  const res = db.prepare('DELETE FROM exercise_templates WHERE id = ?').run(id);
  if (Number(res.changes) > 0) {
    for (const mediaUrl of [existing.thumbnail_url, existing.video_url]) {
      try {
        removeManagedUpload(mediaUrl);
      } catch (err) {
        console.error('[PlateLog Upload] Hareket medyası silinemedi:', err);
      }
    }
  }
  return Number(res.changes) > 0;
}

// ---------------- Routines ----------------

function hydrateRoutines(rows: Array<Record<string, unknown>>): Routine[] {
  if (rows.length === 0) return [];
  const db = getDb();
  const getExStmt = db.prepare(
        `SELECT re.*, et.title AS template_title, et.type AS template_type,
          et.primary_muscle_group, et.secondary_muscle_groups, et.equipment, et.thumbnail_url, et.video_url
     FROM routine_exercises re
     JOIN exercise_templates et ON et.id = re.exercise_template_id
     WHERE re.routine_id = ?
     ORDER BY re.sort_order ASC`
  );
  const getSetsStmt = db.prepare(
    'SELECT * FROM routine_sets WHERE routine_exercise_id = ? ORDER BY sort_order ASC'
  );

  return rows.map((r) => {
    const exRows = getExStmt.all(String(r.id));
    const exercises: RoutineExercise[] = exRows.map((er) => {
      const setRows = getSetsStmt.all(Number(er.id));
      const sets: RoutineSet[] = setRows.map((sr) => ({
        id: Number(sr.id),
        sort_order: Number(sr.sort_order),
        type: String(sr.type || 'normal') as SetType,
        weight_kg: sr.weight_kg !== null ? Number(sr.weight_kg) : null,
        reps: sr.reps !== null ? Number(sr.reps) : null,
        rep_range_start: sr.rep_range_start !== null ? Number(sr.rep_range_start) : null,
        rep_range_end: sr.rep_range_end !== null ? Number(sr.rep_range_end) : null,
        duration_seconds: sr.duration_seconds !== null ? Number(sr.duration_seconds) : null,
        distance_meters: sr.distance_meters !== null ? Number(sr.distance_meters) : null,
        custom_metric: sr.custom_metric !== null ? Number(sr.custom_metric) : null,
      }));
      return {
        id: Number(er.id),
        exercise_template_id: String(er.exercise_template_id),
        sort_order: Number(er.sort_order),
        notes: er.notes ? String(er.notes) : null,
        rest_seconds: Number(er.rest_seconds ?? 60),
        superset_id: er.superset_id !== null ? Number(er.superset_id) : null,
        title: String(er.template_title),
        type: String(er.template_type),
        primary_muscle_group: String(er.primary_muscle_group),
        secondary_muscle_groups: parseJsonArray(er.secondary_muscle_groups),
        equipment: String(er.equipment),
        thumbnail_url: er.thumbnail_url ? String(er.thumbnail_url) : null,
        video_url: er.video_url ? String(er.video_url) : null,
        sets,
      };
    });

    return {
      id: String(r.id),
      profile_id: String(r.profile_id),
      title: String(r.title),
      notes: r.notes ? String(r.notes) : null,
      sort_order: Number(r.sort_order ?? 0),
      weekdays: parseWeekdays(r.weekdays),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
      exercises,
    };
  });
}

const routineVersionSnapshotSchema = z.object({
  title: z.string().min(1),
  notes: z.string().nullable(),
  sort_order: z.number(),
  exercises: z.array(
    z.object({
      exercise_template_id: z.string().min(1),
      title: z.string().optional(),
      notes: z.string().nullable(),
      rest_seconds: z.number(),
      superset_id: z.number().nullable(),
      sets: z.array(
        z.object({
          type: z.enum(['normal', 'warmup', 'dropset', 'failure']),
          weight_kg: z.number().nullable(),
          reps: z.number().nullable(),
          rep_range_start: z.number().nullable(),
          rep_range_end: z.number().nullable(),
          duration_seconds: z.number().nullable(),
          distance_meters: z.number().nullable(),
          custom_metric: z.number().nullable(),
        })
      ),
    })
  ),
});

export type RoutineVersionSnapshot = z.infer<typeof routineVersionSnapshotSchema>;

function createRoutineVersionSnapshot(routine: Routine): RoutineVersionSnapshot {
  return {
    title: routine.title,
    notes: routine.notes,
    sort_order: routine.sort_order,
    exercises: routine.exercises.map((exercise) => ({
      exercise_template_id: exercise.exercise_template_id,
      title: exercise.title,
      notes: exercise.notes,
      rest_seconds: exercise.rest_seconds,
      superset_id: exercise.superset_id,
      sets: exercise.sets.map((set) => ({
        type: set.type,
        weight_kg: set.weight_kg,
        reps: set.reps,
        rep_range_start: set.rep_range_start,
        rep_range_end: set.rep_range_end,
        duration_seconds: set.duration_seconds,
        distance_meters: set.distance_meters,
        custom_metric: set.custom_metric,
      })),
    })),
  };
}

function insertRoutineVersion(db: ReturnType<typeof getDb>, routine: Routine): void {
  const snapshot = createRoutineVersionSnapshot(routine);
  const versionNumber = Number(
    db
      .prepare(
        'SELECT COALESCE(MAX(version_number), 0) + 1 AS next_number FROM routine_versions WHERE routine_id = ?'
      )
      .get(routine.id)?.next_number ?? 1
  );
  db.prepare(
    `INSERT INTO routine_versions (routine_id, version_number, title, exercise_count, snapshot_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    routine.id,
    versionNumber,
    routine.title,
    routine.exercises.length,
    JSON.stringify(snapshot),
    new Date().toISOString()
  );
  trimRoutineVersions(db, routine.id);
}

function trimRoutineVersions(db: ReturnType<typeof getDb>, routineId: string): void {
  db.prepare(
    `DELETE FROM routine_versions
     WHERE routine_id = ?
       AND id NOT IN (
         SELECT id
         FROM routine_versions
         WHERE routine_id = ?
         ORDER BY version_number DESC, id DESC
         LIMIT ?
       )`
  ).run(routineId, routineId, MAX_ROUTINE_VERSIONS);
}

export function listRoutines(profileId?: string): Routine[] {
  const db = getDb();
  const rows = profileId
    ? db
        .prepare('SELECT * FROM routines WHERE profile_id = ? ORDER BY sort_order ASC, title ASC')
        .all(profileId)
    : db.prepare('SELECT * FROM routines ORDER BY profile_id ASC, sort_order ASC, title ASC').all();
  return hydrateRoutines(rows);
}

export function getRoutine(id: string): Routine | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM routines WHERE id = ?').get(id);
  if (!row) return null;
  return hydrateRoutines([row])[0] ?? null;
}

function insertRoutineChildren(
  routineId: string,
  exercises: Array<{
    exercise_template_id: string;
    notes?: string | null;
    rest_seconds?: number;
    superset_id?: number | null;
    sets: Array<{
      type?: SetType;
      weight_kg?: number | null;
      reps?: number | null;
      rep_range_start?: number | null;
      rep_range_end?: number | null;
      duration_seconds?: number | null;
      distance_meters?: number | null;
      custom_metric?: number | null;
    }>;
  }>
): void {
  const db = getDb();
  const insertEx = db.prepare(
    `INSERT INTO routine_exercises (routine_id, exercise_template_id, sort_order, notes, rest_seconds, superset_id)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const insertSet = db.prepare(
    `INSERT INTO routine_sets
      (routine_exercise_id, sort_order, type, weight_kg, reps, rep_range_start, rep_range_end, duration_seconds, distance_meters, custom_metric)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  exercises.forEach((ex, exIdx) => {
    const res = insertEx.run(
      routineId,
      ex.exercise_template_id,
      exIdx,
      ex.notes ?? null,
      ex.rest_seconds ?? 60,
      ex.superset_id ?? null
    );
    const reId = Number(res.lastInsertRowid);
    (ex.sets || []).forEach((s, setIdx) => {
      insertSet.run(
        reId,
        setIdx,
        s.type || 'normal',
        s.weight_kg ?? null,
        s.reps ?? null,
        s.rep_range_start ?? null,
        s.rep_range_end ?? null,
        s.duration_seconds ?? null,
        s.distance_meters ?? null,
        s.custom_metric ?? null
      );
    });
  });
}

export function createRoutine(input: {
  id?: string;
  profile_id: string;
  title: string;
  notes?: string | null;
  weekdays?: number[];
  exercises: Parameters<typeof insertRoutineChildren>[1];
}): Routine {
  const db = getDb();
  const id = input.id?.trim() || crypto.randomUUID();
  const now = new Date().toISOString();
  const maxSortRow = db
    .prepare('SELECT COALESCE(MAX(sort_order), -1) AS m FROM routines WHERE profile_id = ?')
    .get(input.profile_id);
  const sortOrder = Number(maxSortRow?.m ?? -1) + 1;

  withTransaction(db, () => {
    db.prepare(
      `INSERT INTO routines (id, profile_id, title, notes, sort_order, weekdays, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      input.profile_id,
      input.title.trim(),
      input.notes ?? null,
      sortOrder,
      JSON.stringify(normalizeWeekdays(input.weekdays ?? [])),
      now,
      now
    );
    insertRoutineChildren(id, input.exercises || []);
  });

  return getRoutine(id)!;
}

export function updateRoutine(
  id: string,
  input: {
    title?: string;
    notes?: string | null;
    sort_order?: number;
    weekdays?: number[];
    exercises?: Parameters<typeof insertRoutineChildren>[1];
  }
): Routine | null {
  const db = getDb();
  const existing = getRoutine(id);
  if (!existing) return null;
  const existingSnapshot = JSON.stringify(createRoutineVersionSnapshot(existing));
  const now = new Date().toISOString();

  withTransaction(db, () => {
    db.prepare(
      `UPDATE routines SET title = ?, notes = ?, sort_order = ?, weekdays = ?, updated_at = ? WHERE id = ?`
    ).run(
      input.title !== undefined ? input.title.trim() : existing.title,
      input.notes !== undefined ? input.notes : existing.notes,
      input.sort_order !== undefined ? input.sort_order : existing.sort_order,
      JSON.stringify(normalizeWeekdays(input.weekdays ?? existing.weekdays)),
      now,
      id
    );
    if (input.exercises !== undefined) {
      db.prepare('DELETE FROM routine_exercises WHERE routine_id = ?').run(id);
      insertRoutineChildren(id, input.exercises);
    }
    const updated = getRoutine(id);
    if (!updated) throw new Error(t('Rutin güncellemeden sonra bulunamadı: {id}', { id }));
    if (JSON.stringify(createRoutineVersionSnapshot(updated)) !== existingSnapshot) {
      insertRoutineVersion(db, existing);
    }
  });

  return getRoutine(id);
}

export interface RoutineSetFieldPatch {
  set_id: number;
  type?: SetType;
  weight_kg?: number | null;
  reps?: number | null;
  rep_range_start?: number | null;
  rep_range_end?: number | null;
  duration_seconds?: number | null;
  distance_meters?: number | null;
  custom_metric?: number | null;
}

export type RoutineExercisePatchResult =
  | { ok: true; routine: Routine; changed: boolean }
  | {
      ok: false;
      reason:
        | 'routine_not_found'
        | 'exercise_not_found'
        | 'set_not_found'
        | 'duplicate_set_id'
        | 'empty_patch';
    };

export function updateRoutineExercise(
  routineId: string,
  routineExerciseId: number,
  input: {
    notes?: string | null;
    rest_seconds?: number;
    sets?: RoutineSetFieldPatch[];
  }
): RoutineExercisePatchResult {
  const db = getDb();
  const setFields = [
    'type',
    'weight_kg',
    'reps',
    'rep_range_start',
    'rep_range_end',
    'duration_seconds',
    'distance_meters',
    'custom_metric',
  ] as const;

  return withTransaction(db, () => {
    const existing = getRoutine(routineId);
    if (!existing) return { ok: false, reason: 'routine_not_found' };
    const exercise = existing.exercises.find((item) => item.id === routineExerciseId);
    if (!exercise) return { ok: false, reason: 'exercise_not_found' };
    if (input.notes === undefined && input.rest_seconds === undefined && !input.sets?.length) {
      return { ok: false, reason: 'empty_patch' };
    }

    const setIds = new Set<number>();
    for (const patch of input.sets ?? []) {
      if (setIds.has(patch.set_id)) return { ok: false, reason: 'duplicate_set_id' };
      setIds.add(patch.set_id);
      if (!exercise.sets.some((set) => set.id === patch.set_id)) {
        return { ok: false, reason: 'set_not_found' };
      }
      if (setFields.every((field) => patch[field] === undefined)) {
        return { ok: false, reason: 'empty_patch' };
      }
    }

    const before = JSON.stringify(createRoutineVersionSnapshot(existing));
    const exerciseFields: string[] = [];
    const exerciseValues: unknown[] = [];
    if (input.notes !== undefined) {
      exerciseFields.push('notes = ?');
      exerciseValues.push(input.notes);
    }
    if (input.rest_seconds !== undefined) {
      exerciseFields.push('rest_seconds = ?');
      exerciseValues.push(input.rest_seconds);
    }
    if (exerciseFields.length > 0) {
      db.prepare(
        `UPDATE routine_exercises SET ${exerciseFields.join(', ')} WHERE id = ? AND routine_id = ?`
      ).run(...exerciseValues, routineExerciseId, routineId);
    }

    for (const patch of input.sets ?? []) {
      const fields = setFields.filter((field) => patch[field] !== undefined);
      db.prepare(
        `UPDATE routine_sets SET ${fields.map((field) => `${field} = ?`).join(', ')}
         WHERE id = ? AND routine_exercise_id = ?`
      ).run(...fields.map((field) => patch[field]), patch.set_id, routineExerciseId);
    }

    const updated = getRoutine(routineId);
    if (!updated) throw new Error(t('Rutin güncellemeden sonra bulunamadı: {id}', { id: routineId }));
    const changed = JSON.stringify(createRoutineVersionSnapshot(updated)) !== before;
    if (changed) {
      db.prepare('UPDATE routines SET updated_at = ? WHERE id = ?').run(
        new Date().toISOString(),
        routineId
      );
      insertRoutineVersion(db, existing);
    }
    const result = getRoutine(routineId);
    if (!result) throw new Error(t('Rutin güncellemeden sonra bulunamadı: {id}', { id: routineId }));
    return { ok: true, routine: result, changed };
  });
}

export interface RoutineVersionSummary {
  id: number;
  version_number: number;
  title: string;
  exercise_count: number;
  created_at: string;
}

export function listRoutineVersions(routineId: string): RoutineVersionSummary[] {
  return getDb()
    .prepare(
      `SELECT id, version_number, title, exercise_count, created_at
       FROM routine_versions
       WHERE routine_id = ?
       ORDER BY version_number DESC, id DESC`
    )
    .all(routineId)
    .map((row) => ({
      id: Number(row.id),
      version_number: Number(row.version_number),
      title: String(row.title),
      exercise_count: Number(row.exercise_count),
      created_at: String(row.created_at),
    }));
}

export interface RoutineVersionDetails extends RoutineVersionSummary {
  snapshot: RoutineVersionSnapshot;
}

export function getRoutineVersionDetails(
  routineId: string,
  versionId: number
): RoutineVersionDetails | null {
  const row = getDb()
    .prepare(
      `SELECT id, version_number, title, exercise_count, snapshot_json, created_at
       FROM routine_versions
       WHERE routine_id = ? AND id = ?`
    )
    .get(routineId, versionId);
  if (!row) return null;

  const snapshot = routineVersionSnapshotSchema.parse(JSON.parse(String(row.snapshot_json)));
  const getExerciseTitle = getDb().prepare('SELECT title FROM exercise_templates WHERE id = ?');
  for (const exercise of snapshot.exercises) {
    if (exercise.title) continue;
    const template = getExerciseTitle.get(exercise.exercise_template_id);
    if (typeof template?.title === 'string') exercise.title = template.title;
  }

  return {
    id: Number(row.id),
    version_number: Number(row.version_number),
    title: String(row.title),
    exercise_count: Number(row.exercise_count),
    created_at: String(row.created_at),
    snapshot,
  };
}

export interface RoutineVersionBackup {
  routine_id: string;
  version_number: number;
  title: string;
  exercise_count: number;
  snapshot_json: string;
  created_at: string;
}

export function exportRoutineVersionData(): RoutineVersionBackup[] {
  return getDb()
    .prepare(
      `SELECT routine_id, version_number, title, exercise_count, snapshot_json, created_at
       FROM routine_versions
       ORDER BY routine_id ASC, version_number ASC, id ASC`
    )
    .all()
    .map((row) => ({
      routine_id: String(row.routine_id),
      version_number: Number(row.version_number),
      title: String(row.title),
      exercise_count: Number(row.exercise_count),
      snapshot_json: String(row.snapshot_json),
      created_at: String(row.created_at),
    }));
}

export function restoreRoutineVersion(routineId: string, versionId: number): Routine | null {
  const db = getDb();
  const version = db
    .prepare('SELECT snapshot_json FROM routine_versions WHERE id = ? AND routine_id = ?')
    .get(versionId, routineId);
  const existing = getRoutine(routineId);
  if (!version || !existing) return null;

  const snapshot = routineVersionSnapshotSchema.parse(JSON.parse(String(version.snapshot_json)));
  withTransaction(db, () => {
    insertRoutineVersion(db, existing);
    db.prepare(
      `UPDATE routines
       SET title = ?, notes = ?, sort_order = ?, updated_at = ?
       WHERE id = ?`
    ).run(snapshot.title, snapshot.notes, snapshot.sort_order, new Date().toISOString(), routineId);
    db.prepare('DELETE FROM routine_exercises WHERE routine_id = ?').run(routineId);
    insertRoutineChildren(routineId, snapshot.exercises);
  });

  return getRoutine(routineId);
}

export function deleteRoutine(id: string): boolean {
  const db = getDb();
  return withTransaction(db, () => {
    db.prepare('UPDATE workouts SET routine_id = NULL WHERE routine_id = ?').run(id);
    const res = db.prepare('DELETE FROM routines WHERE id = ?').run(id);
    return Number(res.changes) > 0;
  });
}

export function applyRoutineExerciseWeight(
  routineId: string,
  exerciseTemplateId: string,
  newWeightKg: number
): { routine: Routine | null; updatedSets: number } {
  const db = getDb();
  const safeWeight = Math.round(newWeightKg * 100) / 100;
  if (!Number.isFinite(safeWeight) || safeWeight <= 0 || safeWeight > 500) {
    throw new Error(t('Geçersiz hedef ağırlık.'));
  }

  const now = new Date().toISOString();
  let updatedSets = 0;

  withTransaction(db, () => {
    const reRows = db
      .prepare(
        'SELECT id FROM routine_exercises WHERE routine_id = ? AND exercise_template_id = ?'
      )
      .all(routineId, exerciseTemplateId);

    const countWorking = db.prepare(
      "SELECT COUNT(*) AS c FROM routine_sets WHERE routine_exercise_id = ? AND type != 'warmup'"
    );
    const updateWorking = db.prepare(
      "UPDATE routine_sets SET weight_kg = ? WHERE routine_exercise_id = ? AND type != 'warmup'"
    );
    const updateAll = db.prepare(
      'UPDATE routine_sets SET weight_kg = ? WHERE routine_exercise_id = ?'
    );

    for (const row of reRows) {
      const reId = Number(row.id);
      const workingCnt = Number(countWorking.get(reId)?.c ?? 0);
      const res =
        workingCnt > 0 ? updateWorking.run(safeWeight, reId) : updateAll.run(safeWeight, reId);
      updatedSets += Number(res.changes);
    }

    if (updatedSets > 0) {
      db.prepare('UPDATE routines SET updated_at = ? WHERE id = ?').run(now, routineId);
    }
  });

  return { routine: getRoutine(routineId), updatedSets };
}

export function reorderRoutines(profileId: string, routineIds: string[]): Routine[] {
  const db = getDb();
  const stmt = db.prepare(
    'UPDATE routines SET sort_order = ?, updated_at = ? WHERE id = ? AND profile_id = ?'
  );
  const now = new Date().toISOString();
  withTransaction(db, () => {
    routineIds.forEach((id, idx) => {
      stmt.run(idx, now, id, profileId);
    });
  });
  return listRoutines(profileId);
}

// ---------------- Workouts ----------------

function sanitizeCaloriesBurned(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.min(10000, Math.round(n));
}

function hydrateWorkouts(rows: Array<Record<string, unknown>>): Workout[] {
  if (rows.length === 0) return [];
  const db = getDb();
  const getExStmt = db.prepare(
    `SELECT we.*, et.type AS template_type, et.primary_muscle_group, et.secondary_muscle_groups, et.equipment, et.thumbnail_url, et.video_url
     FROM workout_exercises we
     LEFT JOIN exercise_templates et ON et.id = we.exercise_template_id
     WHERE we.workout_id = ?
     ORDER BY we.sort_order ASC`
  );
  const getSetsStmt = db.prepare(
    'SELECT * FROM workout_sets WHERE workout_exercise_id = ? ORDER BY sort_order ASC'
  );

  return rows.map((r) => {
    const exRows = getExStmt.all(String(r.id));
    const exercises: WorkoutExercise[] = exRows.map((er) => {
      const setRows = getSetsStmt.all(Number(er.id));
      const sets: WorkoutSet[] = setRows.map((sr) => ({
        id: Number(sr.id),
        sort_order: Number(sr.sort_order),
        type: String(sr.type || 'normal') as SetType,
        weight_kg: sr.weight_kg !== null ? Number(sr.weight_kg) : null,
        reps: sr.reps !== null ? Number(sr.reps) : null,
        duration_seconds: sr.duration_seconds !== null ? Number(sr.duration_seconds) : null,
        distance_meters: sr.distance_meters !== null ? Number(sr.distance_meters) : null,
        rpe: sr.rpe !== null ? Number(sr.rpe) : null,
        custom_metric: sr.custom_metric !== null ? Number(sr.custom_metric) : null,
        completed: Number(sr.completed ?? 1) === 1,
      }));
      return {
        id: Number(er.id),
        exercise_template_id: String(er.exercise_template_id),
        title: String(er.title),
        sort_order: Number(er.sort_order),
        notes: er.notes ? String(er.notes) : null,
        superset_id: er.superset_id !== null ? Number(er.superset_id) : null,
        type: er.template_type ? String(er.template_type) : 'weight_reps',
        primary_muscle_group: er.primary_muscle_group ? String(er.primary_muscle_group) : 'other',
        secondary_muscle_groups: parseJsonArray(er.secondary_muscle_groups),
        equipment: er.equipment ? String(er.equipment) : 'other',
        thumbnail_url: er.thumbnail_url ? String(er.thumbnail_url) : null,
        video_url: er.video_url ? String(er.video_url) : null,
        sets,
      };
    });

    return {
      id: String(r.id),
      profile_id: String(r.profile_id),
      routine_id: r.routine_id ? String(r.routine_id) : null,
      title: String(r.title),
      description: r.description ? String(r.description) : null,
      calories_burned:
        r.calories_burned !== null && r.calories_burned !== undefined
          ? Number(r.calories_burned)
          : null,
      start_time: String(r.start_time),
      end_time: String(r.end_time),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
      exercises,
    };
  });
}

export function listWorkouts(
  profileId: string,
  limit = 20,
  offset = 0
): { workouts: Workout[]; total: number } {
  const db = getDb();
  const countRow = db
    .prepare('SELECT COUNT(*) AS cnt FROM workouts WHERE profile_id = ?')
    .get(profileId);
  const total = Number(countRow?.cnt ?? 0);

  const rows =
    limit <= 0
      ? db
          .prepare('SELECT * FROM workouts WHERE profile_id = ? ORDER BY start_time DESC')
          .all(profileId)
      : db
          .prepare(
            'SELECT * FROM workouts WHERE profile_id = ? ORDER BY start_time DESC LIMIT ? OFFSET ?'
          )
          .all(profileId, limit, offset);

  return {
    workouts: hydrateWorkouts(rows),
    total,
  };
}

export function getWorkout(id: string): Workout | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM workouts WHERE id = ?').get(id);
  if (!row) return null;
  return hydrateWorkouts([row])[0] ?? null;
}

function insertWorkoutChildren(
  workoutId: string,
  exercises: Array<{
    exercise_template_id: string;
    title?: string;
    notes?: string | null;
    superset_id?: number | null;
    sets: Array<{
      type?: SetType;
      weight_kg?: number | null;
      reps?: number | null;
      duration_seconds?: number | null;
      distance_meters?: number | null;
      rpe?: number | null;
      custom_metric?: number | null;
      completed?: boolean;
    }>;
  }>
): void {
  const db = getDb();
  const findTemplate = db.prepare('SELECT title FROM exercise_templates WHERE id = ?');
  const insertEx = db.prepare(
    `INSERT INTO workout_exercises (workout_id, exercise_template_id, title, sort_order, notes, superset_id)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const insertSet = db.prepare(
    `INSERT INTO workout_sets
      (workout_exercise_id, sort_order, type, weight_kg, reps, duration_seconds, distance_meters, rpe, custom_metric, completed)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  exercises.forEach((ex, exIdx) => {
    const tpl = findTemplate.get(ex.exercise_template_id);
    const title = ex.title || (tpl ? String(tpl.title) : t('Egzersiz'));
    const res = insertEx.run(
      workoutId,
      ex.exercise_template_id,
      title,
      exIdx,
      ex.notes ?? null,
      ex.superset_id ?? null
    );
    const weId = Number(res.lastInsertRowid);
    (ex.sets || []).forEach((s, setIdx) => {
      insertSet.run(
        weId,
        setIdx,
        s.type || 'normal',
        s.weight_kg ?? null,
        s.reps ?? null,
        s.duration_seconds ?? null,
        s.distance_meters ?? null,
        s.rpe ?? null,
        s.custom_metric ?? null,
        s.completed === false ? 0 : 1
      );
    });
  });
}

export function createWorkout(input: {
  id?: string;
  profile_id: string;
  routine_id?: string | null;
  title: string;
  description?: string | null;
  calories_burned?: number | null;
  start_time: string;
  end_time: string;
  exercises: Parameters<typeof insertWorkoutChildren>[1];
  updateRoutine?: boolean;
  routineExercises?: Parameters<typeof insertRoutineChildren>[1];
}): Workout {
  const db = getDb();
  const id = input.id?.trim() || crypto.randomUUID();
  const now = new Date().toISOString();
  const caloriesBurned = sanitizeCaloriesBurned(input.calories_burned);

  withTransaction(db, () => {
    db.prepare(
      `INSERT INTO workouts (id, profile_id, routine_id, title, description, calories_burned, start_time, end_time, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      input.profile_id,
      input.routine_id ?? null,
      input.title.trim(),
      input.description ?? null,
      caloriesBurned,
      input.start_time,
      input.end_time,
      now,
      now
    );
    insertWorkoutChildren(id, input.exercises || []);

    if (input.updateRoutine && input.routine_id) {
      const existingRoutine = getRoutine(input.routine_id);
      if (existingRoutine) {
        db.prepare('DELETE FROM routine_exercises WHERE routine_id = ?').run(input.routine_id);

        if (Array.isArray(input.routineExercises)) {
          insertRoutineChildren(input.routine_id, input.routineExercises);
        } else {
          const existingByTemplate = new Map<string, RoutineExercise[]>();
          existingRoutine.exercises.forEach((re) => {
            const queue = existingByTemplate.get(re.exercise_template_id) ?? [];
            queue.push(re);
            existingByTemplate.set(re.exercise_template_id, queue);
          });

          insertRoutineChildren(
            input.routine_id,
            (input.exercises || []).map((ex) => {
              const queue = existingByTemplate.get(ex.exercise_template_id);
              const matched = queue && queue.length > 0 ? queue.shift() : undefined;
              const ranges = matched
                ? matched.sets.map((rs) => ({ start: rs.rep_range_start, end: rs.rep_range_end }))
                : [];
              return {
                exercise_template_id: ex.exercise_template_id,
                notes: ex.notes ?? null,
                rest_seconds: matched?.rest_seconds ?? 60,
                superset_id: ex.superset_id ?? null,
                sets: (ex.sets || []).map((s, idx) => {
                  const rr = ranges[idx];
                  const hasRange = rr && (rr.start !== null || rr.end !== null);
                  return {
                    type: s.type || 'normal',
                    weight_kg: s.weight_kg ?? null,
                    reps: hasRange ? null : (s.reps ?? null),
                    rep_range_start: hasRange ? rr.start : null,
                    rep_range_end: hasRange ? rr.end : null,
                    duration_seconds: s.duration_seconds ?? null,
                    distance_meters: s.distance_meters ?? null,
                    custom_metric: s.custom_metric ?? null,
                  };
                }),
              };
            })
          );
        }

        db.prepare('UPDATE routines SET updated_at = ? WHERE id = ?').run(now, input.routine_id);
      }
    }
  });

  return getWorkout(id)!;
}

export function updateWorkout(
  id: string,
  input: {
    title?: string;
    description?: string | null;
    calories_burned?: number | null;
    start_time?: string;
    end_time?: string;
    exercises?: Parameters<typeof insertWorkoutChildren>[1];
  }
): Workout | null {
  const db = getDb();
  const existing = getWorkout(id);
  if (!existing) return null;
  const now = new Date().toISOString();
  const caloriesBurned =
    input.calories_burned !== undefined
      ? sanitizeCaloriesBurned(input.calories_burned)
      : existing.calories_burned ?? null;

  withTransaction(db, () => {
    db.prepare(
      `UPDATE workouts SET title = ?, description = ?, calories_burned = ?, start_time = ?, end_time = ?, updated_at = ? WHERE id = ?`
    ).run(
      input.title !== undefined ? input.title.trim() : existing.title,
      input.description !== undefined ? input.description : existing.description,
      caloriesBurned,
      input.start_time ?? existing.start_time,
      input.end_time ?? existing.end_time,
      now,
      id
    );
    if (input.exercises !== undefined) {
      db.prepare('DELETE FROM workout_exercises WHERE workout_id = ?').run(id);
      insertWorkoutChildren(id, input.exercises);
    }
  });

  return getWorkout(id);
}

export function deleteWorkout(id: string): boolean {
  const db = getDb();
  const res = db.prepare('DELETE FROM workouts WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

// ---------------- Previous Sets & Audit ----------------

export function getPreviousSetsForExercises(
  profileId: string,
  exerciseTemplateIds: string[],
  routineId?: string | null
): Record<string, WorkoutSet[]> {
  const db = getDb();
  const result: Record<string, WorkoutSet[]> = {};
  const uniqueIds = Array.from(new Set(exerciseTemplateIds.filter(Boolean)));
  if (uniqueIds.length === 0) return result;

  const normalizedRoutineId = routineId?.trim() || null;
  const findLatestWeInRoutine = db.prepare(
    `SELECT we.id AS we_id
     FROM workout_exercises we
     JOIN workouts w ON w.id = we.workout_id
     WHERE w.profile_id = ? AND we.exercise_template_id = ? AND w.routine_id = ?
     ORDER BY w.start_time DESC
     LIMIT 1`
  );
  const findLatestWe = db.prepare(
    `SELECT we.id AS we_id
     FROM workout_exercises we
     JOIN workouts w ON w.id = we.workout_id
     WHERE w.profile_id = ? AND we.exercise_template_id = ?
     ORDER BY w.start_time DESC
     LIMIT 1`
  );
  const findSets = db.prepare(
    'SELECT * FROM workout_sets WHERE workout_exercise_id = ? ORDER BY sort_order ASC'
  );

  for (const exId of uniqueIds) {
    const we =
      (normalizedRoutineId
        ? findLatestWeInRoutine.get(profileId, exId, normalizedRoutineId)
        : undefined) ?? findLatestWe.get(profileId, exId);
    if (!we) {
      result[exId] = [];
      continue;
    }
    const setsRows = findSets.all(Number(we.we_id));
    result[exId] = setsRows.map((sr) => ({
      id: Number(sr.id),
      sort_order: Number(sr.sort_order),
      type: String(sr.type || 'normal') as SetType,
      weight_kg: sr.weight_kg !== null ? Number(sr.weight_kg) : null,
      reps: sr.reps !== null ? Number(sr.reps) : null,
      duration_seconds: sr.duration_seconds !== null ? Number(sr.duration_seconds) : null,
      distance_meters: sr.distance_meters !== null ? Number(sr.distance_meters) : null,
      rpe: sr.rpe !== null ? Number(sr.rpe) : null,
      custom_metric: sr.custom_metric !== null ? Number(sr.custom_metric) : null,
      completed: Number(sr.completed ?? 1) === 1,
    }));
  }

  return result;
}

function formatRoutineSetReps(s: RoutineSet): string {
  if (s.reps !== null && s.reps !== undefined) return String(s.reps);
  if (s.rep_range_start !== null || s.rep_range_end !== null) {
    return `${s.rep_range_start ?? ''}-${s.rep_range_end ?? ''}`;
  }
  if (s.duration_seconds !== null) return t('{n}sn', { n: s.duration_seconds });
  return '-';
}

function formatWorkoutSetReps(s: WorkoutSet): string {
  if (s.reps !== null && s.reps !== undefined) return String(s.reps);
  if (s.duration_seconds !== null) return t('{n}sn', { n: s.duration_seconds });
  return '-';
}

export function auditProgression(profileId: string): AuditItem[] {
  const db = getDb();
  const defaultGymId = ensureDefaultGymId(db);
  const profileRow = db
    .prepare(
      `SELECT g.plate_inventory, g.bar_inventory, g.station_presets, g.fixed_dumbbells
       FROM profiles p
       LEFT JOIN gyms g ON g.id = COALESCE(p.active_gym_id, ?)
       WHERE p.id = ?`
    )
    .get(defaultGymId, profileId);
  const plateInventory = parsePlateInventory(profileRow?.plate_inventory);
  const barInventory = parseBarInventory(profileRow?.bar_inventory);
  const stationPresets = parseStationPresets(profileRow?.station_presets);
  const fixedDumbbells = Number(profileRow?.fixed_dumbbells ?? 0) === 1;

  const routines = listRoutines(profileId);
  const { workouts } = listWorkouts(profileId, 100, 0);
  const workoutsByRoutine = new Map<string, Workout[]>();

  for (const w of workouts) {
    if (!w.routine_id) continue;
    const list = workoutsByRoutine.get(w.routine_id) ?? [];
    list.push(w);
    workoutsByRoutine.set(w.routine_id, list);
  }

  const items: AuditItem[] = [];

  for (const routine of routines) {
    const wList = workoutsByRoutine.get(routine.id);
    if (!wList || wList.length === 0) continue;

    const latest = wList[0];
    const prev = wList[1] ?? null;
    const dateStr = latest.start_time.slice(0, 10);
    const prevDateStr = prev ? prev.start_time.slice(0, 10) : null;

    for (const we of latest.exercises) {
      const le = routine.exercises.find((x) => x.exercise_template_id === we.exercise_template_id);
      if (!le) continue;

      const wNormal = we.sets.filter((s) => s.type === 'normal');
      const lNormal = le.sets.filter((s) => s.type === 'normal');
      const wToCheck = wNormal.length > 0 ? wNormal : we.sets;
      const lToCheck = lNormal.length > 0 ? lNormal : le.sets;
      if (wToCheck.length === 0 || lToCheck.length === 0) continue;

      const wMaxWeight = Math.max(...wToCheck.map((s) => s.weight_kg ?? 0));
      const lMaxWeight = Math.max(...lToCheck.map((s) => s.weight_kg ?? 0));

      let pMaxWeight: number | null = null;
      if (prev) {
        const pe = prev.exercises.find((x) => x.exercise_template_id === we.exercise_template_id);
        if (pe && pe.sets.length > 0) {
          const pNormal = pe.sets.filter((s) => s.type === 'normal');
          const pToCheck = pNormal.length > 0 ? pNormal : pe.sets;
          pMaxWeight = Math.max(...pToCheck.map((s) => s.weight_kg ?? 0));
        }
      }

      const wSummary = we.sets
        .map((s) => `${s.weight_kg ?? '-'}kg × ${formatWorkoutSetReps(s)}`)
        .join(', ');
      const lSummary = le.sets
        .map((s) => `${s.weight_kg ?? '-'}kg × ${formatRoutineSetReps(s)}`)
        .join(', ');

      if (Math.abs(wMaxWeight - lMaxWeight) > 0.01 && (wMaxWeight > 0 || lMaxWeight > 0)) {
        let tag: AuditItem['tag'] = msg('HEDEF');
        if (wMaxWeight > lMaxWeight) tag = msg('ARTIŞ');
        else if (pMaxWeight !== null && pMaxWeight > wMaxWeight + 0.01) tag = msg('DÜŞÜŞ');

        items.push({
          routine_id: routine.id,
          routine_title: routine.title,
          workout_date: dateStr,
          prev_workout_date: prevDateStr,
          exercise_template_id: we.exercise_template_id,
          exercise_title: we.title,
          tag,
          workout_max_weight: wMaxWeight,
          routine_max_weight: lMaxWeight,
          prev_max_weight: pMaxWeight,
          workout_summary: wSummary,
          routine_summary: lSummary,
          note: null,
        });
      } else if (
        wMaxWeight > 0 &&
        Math.abs(wMaxWeight - lMaxWeight) <= 0.01 &&
        wNormal.length > 0 &&
        lNormal.length > 0 &&
        wNormal.length >= lNormal.length
      ) {
        const wTotalReps = wNormal.reduce((acc, s) => acc + (s.reps ?? 0), 0);
        const lMaxTargetReps = lNormal.reduce(
          (acc, s) => acc + (s.rep_range_end ?? s.reps ?? 0),
          0
        );
        const allSetsHitCeiling = wNormal.every((s, idx) => {
          const target = lNormal[idx] || lNormal[lNormal.length - 1];
          const ceiling = target.rep_range_end ?? target.reps ?? 999;
          return (s.reps ?? 0) >= ceiling;
        });

        if (lMaxTargetReps > 0 && (wTotalReps > lMaxTargetReps || allSetsHitCeiling)) {
          const inferredBarId = inferBarId(
            {
              title: we.title,
              notes: le.notes || we.notes,
              equipment: le.equipment || we.equipment,
              weightKg: wMaxWeight,
            },
            barInventory
          );
          const inferredBar = barInventory.find((b) => b.id === inferredBarId);
          if (fixedDumbbells && inferredBar && isDumbbellBar(inferredBar)) {
            const step = wMaxWeight < 10 ? 1 : 2.5;
            const nextWeight = Math.round((wMaxWeight + step) * 10) / 10;
            const pct =
              wMaxWeight > 0 ? Math.round(((nextWeight - wMaxWeight) / wMaxWeight) * 1000) / 10 : null;
            items.push({
              routine_id: routine.id,
              routine_title: routine.title,
              workout_date: dateStr,
              prev_workout_date: prevDateStr,
              exercise_template_id: we.exercise_template_id,
              exercise_title: we.title,
              tag: msg('KİLO ARTIR'),
              workout_max_weight: wMaxWeight,
              routine_max_weight: lMaxWeight,
              prev_max_weight: pMaxWeight,
              workout_summary: wSummary,
              routine_summary: lSummary,
              note: t('Toplam {total} tekrar yapıldı (Hedef tavan: {target}).', { total: wTotalReps, target: lMaxTargetReps }),
              recommended_weight_kg: nextWeight,
              recommended_pct: pct,
              recommended_bar_name: inferredBar.name,
              recommended_plate_hint: t('Hazır döküm dambıl (+1 / +2.5 kg adım)'),
              at_equipment_limit: false,
            });
          } else {
            const rec = recommendNextWeight({
              currentWeight: wMaxWeight,
              barId: inferredBarId,
              inventory: plateInventory,
              bars: barInventory,
              stations: stationPresets,
              pairMode: Boolean(inferredBar?.supports_pair),
            });

            items.push({
              routine_id: routine.id,
              routine_title: routine.title,
              workout_date: dateStr,
              prev_workout_date: prevDateStr,
              exercise_template_id: we.exercise_template_id,
              exercise_title: we.title,
              tag: msg('KİLO ARTIR'),
              workout_max_weight: wMaxWeight,
              routine_max_weight: lMaxWeight,
              prev_max_weight: pMaxWeight,
              workout_summary: wSummary,
              routine_summary: lSummary,
              note: t('Toplam {total} tekrar yapıldı (Hedef tavan: {target}).', { total: wTotalReps, target: lMaxTargetReps }),
              recommended_weight_kg: rec.nextWeightKg,
              recommended_pct: rec.increasePct,
              recommended_bar_name: rec.bar.name,
              recommended_plate_hint: rec.plateHint,
              at_equipment_limit: rec.atLimit,
            });
          }
        }
      }
    }
  }

  return items;
}

// ---------------- Profile Stats ----------------

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMondayStart(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0 = Sunday, 1 = Monday
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function formatWeekShort(date: Date): string {
  try {
    return new Intl.DateTimeFormat(localeTag(), {
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return toLocalDateKey(date).slice(5);
  }
}

export function getProfileStats(profileId: string, weeks = 12): ProfileStatsResponse {
  const db = getDb();
  const safeWeeks = Math.min(Math.max(4, Math.floor(weeks)), 52);

  const workoutRows = db
    .prepare(
      'SELECT id, title, start_time, end_time FROM workouts WHERE profile_id = ? ORDER BY start_time DESC'
    )
    .all(profileId);

  const setRows = db
    .prepare(
      `SELECT w.id AS workout_id, ws.weight_kg, ws.reps
       FROM workout_sets ws
       JOIN workout_exercises we ON we.id = ws.workout_exercise_id
       JOIN workouts w ON w.id = we.workout_id
       WHERE w.profile_id = ? AND ws.completed = 1`
    )
    .all(profileId);

  const workoutMetrics = new Map<string, { reps: number; volume: number; sets: number }>();
  let totalVolumeKg = 0;
  let totalSets = 0;

  for (const sr of setRows) {
    const wid = String(sr.workout_id);
    const reps = sr.reps !== null ? Number(sr.reps) : 0;
    const weight = sr.weight_kg !== null ? Number(sr.weight_kg) : 0;
    const vol = reps > 0 && weight > 0 ? reps * weight : 0;

    totalSets++;
    totalVolumeKg += vol;

    const cur = workoutMetrics.get(wid) ?? { reps: 0, volume: 0, sets: 0 };
    cur.reps += reps > 0 ? reps : 0;
    cur.volume += vol;
    cur.sets++;
    workoutMetrics.set(wid, cur);
  }

  const currentMonday = getMondayStart(new Date());
  const buckets = new Map<string, WeeklyStatBucket>();
  const orderedBuckets: WeeklyStatBucket[] = [];

  for (let i = safeWeeks - 1; i >= 0; i--) {
    const d = new Date(currentMonday);
    d.setDate(currentMonday.getDate() - i * 7);
    const key = toLocalDateKey(d);
    const bucket: WeeklyStatBucket = {
      week_start: key,
      label: formatWeekShort(d),
      duration_minutes: 0,
      total_reps: 0,
      total_volume_kg: 0,
      workout_count: 0,
    };
    buckets.set(key, bucket);
    orderedBuckets.push(bucket);
  }

  const dailyMap = new Map<string, WeeklyStatBucket>();
  const daily30d: WeeklyStatBucket[] = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const key = toLocalDateKey(d);
    const dayBucket: WeeklyStatBucket = {
      week_start: key,
      label: formatWeekShort(d),
      duration_minutes: 0,
      total_reps: 0,
      total_volume_kg: 0,
      workout_count: 0,
    };
    dailyMap.set(key, dayBucket);
    daily30d.push(dayBucket);
  }

  const activeWeekKeys = new Set<string>();
  const calendarWorkouts: CalendarWorkoutItem[] = [];

  for (const wr of workoutRows) {
    const id = String(wr.id);
    const startIso = String(wr.start_time);
    const endIso = String(wr.end_time || wr.start_time);
    const startDate = new Date(startIso);
    const endDate = new Date(endIso);
    const durationMinutes = Math.max(
      1,
      Math.round((endDate.getTime() - startDate.getTime()) / 60000)
    );
    const dateKey = toLocalDateKey(startDate);
    const weekKey = toLocalDateKey(getMondayStart(startDate));
    activeWeekKeys.add(weekKey);

    calendarWorkouts.push({
      id,
      title: String(wr.title),
      start_time: startIso,
      end_time: endIso,
      duration_minutes: durationMinutes,
      date_key: dateKey,
    });

    const m = workoutMetrics.get(id) ?? { reps: 0, volume: 0, sets: 0 };

    const bucket = buckets.get(weekKey);
    if (bucket) {
      bucket.duration_minutes += durationMinutes;
      bucket.total_reps += m.reps;
      bucket.total_volume_kg = Math.round((bucket.total_volume_kg + m.volume) * 10) / 10;
      bucket.workout_count += 1;
    }

    const dayBucket = dailyMap.get(dateKey);
    if (dayBucket) {
      dayBucket.duration_minutes += durationMinutes;
      dayBucket.total_reps += m.reps;
      dayBucket.total_volume_kg = Math.round((dayBucket.total_volume_kg + m.volume) * 10) / 10;
      dayBucket.workout_count += 1;
    }
  }

  // Compute consecutive weekly streak ending at current week (or previous week if none yet this week)
  let weekStreak = 0;
  const checkWeek = new Date(currentMonday);
  if (!activeWeekKeys.has(toLocalDateKey(checkWeek))) {
    checkWeek.setDate(checkWeek.getDate() - 7);
  }
  while (activeWeekKeys.has(toLocalDateKey(checkWeek))) {
    weekStreak++;
    checkWeek.setDate(checkWeek.getDate() - 7);
  }

  const thisWeek = orderedBuckets[orderedBuckets.length - 1];

  // Build 7-day and 30-day muscle heatmaps from recent workouts
  const nowMs = Date.now();
  const cutoff7d = nowMs - 7 * 86400000;
  const cutoff30d = nowMs - 30 * 86400000;
  const recentWorkoutIds30d = new Set<string>();
  const recentWorkoutIds7d = new Set<string>();
  let duration7dMinutes = 0;
  let duration30dMinutes = 0;

  for (const cw of calendarWorkouts) {
    const t = new Date(cw.start_time).getTime();
    if (t >= cutoff30d) {
      recentWorkoutIds30d.add(cw.id);
      duration30dMinutes += cw.duration_minutes;
      if (t >= cutoff7d) {
        recentWorkoutIds7d.add(cw.id);
        duration7dMinutes += cw.duration_minutes;
      }
    }
  }

  const heatmap7d: HeatmapWorkoutExerciseItem[] = [];
  const heatmap30d: HeatmapWorkoutExerciseItem[] = [];

  if (recentWorkoutIds30d.size > 0) {
    const weRows = db
      .prepare(
        `SELECT we.id AS we_id, we.workout_id, et.primary_muscle_group, et.secondary_muscle_groups
         FROM workout_exercises we
         JOIN workouts w ON w.id = we.workout_id
         LEFT JOIN exercise_templates et ON et.id = we.exercise_template_id
         WHERE w.profile_id = ? AND w.start_time >= ?`
      )
      .all(profileId, new Date(cutoff30d).toISOString());

    const getWeSets = db.prepare(
      'SELECT duration_seconds FROM workout_sets WHERE workout_exercise_id = ?'
    );

    for (const row of weRows) {
      const wid = String(row.workout_id);
      if (!recentWorkoutIds30d.has(wid)) continue;
      const sets = getWeSets.all(Number(row.we_id)).map((s) => ({
        duration_seconds: s.duration_seconds !== null ? Number(s.duration_seconds) : null,
      }));
      const item: HeatmapWorkoutExerciseItem = {
        primary_muscle_group: row.primary_muscle_group ? String(row.primary_muscle_group) : 'other',
        secondary_muscle_groups: parseJsonArray(row.secondary_muscle_groups),
        sets,
      };
      heatmap30d.push(item);
      if (recentWorkoutIds7d.has(wid)) {
        heatmap7d.push(item);
      }
    }
  }

  return {
    total_workouts: workoutRows.length,
    total_volume_kg: Math.round(totalVolumeKg),
    total_sets: totalSets,
    this_week_duration_minutes: thisWeek?.duration_minutes ?? 0,
    this_week_reps: thisWeek?.total_reps ?? 0,
    this_week_volume_kg: Math.round(thisWeek?.total_volume_kg ?? 0),
    week_streak: weekStreak,
    weekly: orderedBuckets,
    daily_30d: daily30d,
    calendar_workouts: calendarWorkouts,
    heatmap_7d: heatmap7d,
    heatmap_30d: heatmap30d,
    duration_7d_minutes: duration7dMinutes,
    duration_30d_minutes: duration30dMinutes,
  };
}

export function getExercisePRs(
  profileId: string,
  exerciseTemplateIds: string[]
): Record<string, ExercisePR> {
  const db = getDb();
  const result: Record<string, ExercisePR> = {};
  const uniqueIds = Array.from(new Set(exerciseTemplateIds.filter(Boolean)));
  if (uniqueIds.length === 0) return result;

  const stmt = db.prepare(
    `SELECT ws.weight_kg, ws.reps
     FROM workout_sets ws
     JOIN workout_exercises we ON we.id = ws.workout_exercise_id
     JOIN workouts w ON w.id = we.workout_id
     WHERE w.profile_id = ? AND we.exercise_template_id = ? AND ws.completed = 1 AND ws.type != 'warmup'`
  );

  for (const exId of uniqueIds) {
    const rows = stmt.all(profileId, exId);
    let maxWeight = 0;
    let maxE1rm = 0;
    let maxVolume = 0;

    for (const r of rows) {
      const w = r.weight_kg !== null ? Number(r.weight_kg) : 0;
      const reps = r.reps !== null ? Number(r.reps) : 0;
      if (w > maxWeight) maxWeight = w;
      if (w > 0 && reps > 0) {
        const e1rm = reps === 1 ? w : Math.round(w * (1 + reps / 30) * 10) / 10;
        const vol = Math.round(w * reps * 10) / 10;
        if (e1rm > maxE1rm) maxE1rm = e1rm;
        if (vol > maxVolume) maxVolume = vol;
      }
    }

    result[exId] = {
      max_weight: maxWeight,
      max_e1rm: maxE1rm,
      max_volume: maxVolume,
    };
  }

  return result;
}

export function getExerciseStats(
  exerciseTemplateId: string,
  profileId: string
): ExerciseStats {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT w.id AS workout_id, w.title AS workout_title, w.start_time,
              ws.type AS set_type, ws.weight_kg, ws.reps
       FROM workout_sets ws
       JOIN workout_exercises we ON we.id = ws.workout_exercise_id
       JOIN workouts w ON w.id = we.workout_id
       WHERE w.profile_id = ? AND we.exercise_template_id = ? AND ws.completed = 1
       ORDER BY w.start_time ASC, we.id ASC, ws.sort_order ASC`
    )
    .all(profileId, exerciseTemplateId);

  const sessionsMap = new Map<string, ExerciseSessionPoint>();
  const orderedSessions: ExerciseSessionPoint[] = [];

  let totalSets = 0;
  let totalReps = 0;
  let totalVolume = 0;
  let maxWeight = 0;
  let maxWeightDate: string | null = null;
  let maxE1rm = 0;
  let maxE1rmDate: string | null = null;
  let bestSetVolume = 0;
  let bestSetLabel: string | null = null;

  for (const r of rows) {
    const wid = String(r.workout_id);
    const startTime = String(r.start_time);
    const setType = String(r.set_type || 'normal');
    const w = r.weight_kg !== null ? Number(r.weight_kg) : 0;
    const reps = r.reps !== null ? Number(r.reps) : 0;
    const vol = w > 0 && reps > 0 ? Math.round(w * reps * 100) / 100 : 0;

    let session = sessionsMap.get(wid);
    if (!session) {
      session = {
        workout_id: wid,
        workout_title: String(r.workout_title),
        start_time: startTime,
        max_weight: 0,
        max_e1rm: 0,
        session_volume: 0,
        total_reps: 0,
        set_count: 0,
      };
      sessionsMap.set(wid, session);
      orderedSessions.push(session);
    }

    totalSets++;
    session.set_count++;
    if (reps > 0) {
      totalReps += reps;
      session.total_reps += reps;
    }
    if (vol > 0) {
      totalVolume += vol;
      session.session_volume = Math.round((session.session_volume + vol) * 100) / 100;
    }

    if (setType !== 'warmup') {
      if (w > session.max_weight) session.max_weight = w;
      if (w > maxWeight) {
        maxWeight = w;
        maxWeightDate = startTime;
      }
      if (w > 0 && reps > 0) {
        const e1rm = reps === 1 ? w : Math.round(w * (1 + reps / 30) * 10) / 10;
        if (e1rm > session.max_e1rm) session.max_e1rm = e1rm;
        if (e1rm > maxE1rm) {
          maxE1rm = e1rm;
          maxE1rmDate = startTime;
        }
        if (vol > bestSetVolume) {
          bestSetVolume = vol;
          const wFmt = Number.isInteger(w) ? String(w) : Number(w.toFixed(2)).toString();
          bestSetLabel = `${wFmt} kg × ${reps}`;
        }
      }
    }
  }

  let bestSessionVolume = 0;
  let bestSessionDate: string | null = null;
  for (const s of orderedSessions) {
    if (s.session_volume > bestSessionVolume) {
      bestSessionVolume = s.session_volume;
      bestSessionDate = s.start_time;
    }
  }

  const totalSessions = orderedSessions.length;
  const roundedTotalVol = Math.round(totalVolume * 10) / 10;
  const avgSessionVol =
    totalSessions > 0 ? Math.round((totalVolume / totalSessions) * 10) / 10 : 0;

  return {
    total_sessions: totalSessions,
    total_sets: totalSets,
    total_reps: totalReps,
    total_volume_kg: roundedTotalVol,
    avg_session_volume_kg: avgSessionVol,
    max_weight: maxWeight,
    max_weight_date: maxWeightDate,
    max_e1rm: maxE1rm,
    max_e1rm_date: maxE1rmDate,
    best_set_volume: Math.round(bestSetVolume * 10) / 10,
    best_set_label: bestSetLabel,
    best_session_volume: Math.round(bestSessionVolume * 10) / 10,
    best_session_date: bestSessionDate,
    first_workout_date: totalSessions > 0 ? orderedSessions[0].start_time : null,
    last_workout_date: totalSessions > 0 ? orderedSessions[totalSessions - 1].start_time : null,
    sessions: orderedSessions.slice(-30),
  };
}

// ---------------- Backup Restore ----------------

export interface BackupImportSummary {
  gyms: number;
  profiles: number;
  exercises: number;
  routines: number;
  workouts: number;
  foods: number;
  measurements: number;
  nutritionLogs: number;
  hydrationLogs: number;
  calorieBurnLogs: number;
}

export function importBackupData(payload: {
  gyms?: unknown[];
  profiles?: unknown[];
  exercises?: unknown[];
  routines?: unknown[];
  routineVersions?: unknown[];
  workoutsByProfile?: Record<string, unknown[]>;
  foods?: unknown[];
  recipeItems?: unknown[];
  bodyMeasurementsByProfile?: Record<string, unknown[]>;
  nutritionLogsByProfile?: Record<string, unknown[]>;
  hydrationLogsByProfile?: Record<string, unknown[]>;
  calorieBurnLogsByProfile?: Record<string, unknown[]>;
}): BackupImportSummary {
  const db = getDb();
  const now = new Date().toISOString();
  const summary: BackupImportSummary = {
    gyms: 0,
    profiles: 0,
    exercises: 0,
    routines: 0,
    workouts: 0,
    foods: 0,
    measurements: 0,
    nutritionLogs: 0,
    hydrationLogs: 0,
    calorieBurnLogs: 0,
  };

  withTransaction(db, () => {
    const upsertGym = db.prepare(
      `INSERT INTO gyms (id, name, plate_inventory, bar_inventory, station_presets, fixed_dumbbells, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         plate_inventory = excluded.plate_inventory,
         bar_inventory = COALESCE(excluded.bar_inventory, gyms.bar_inventory),
         station_presets = COALESCE(excluded.station_presets, gyms.station_presets),
         fixed_dumbbells = excluded.fixed_dumbbells`
    );

    const hasExplicitGyms = Array.isArray(payload.gyms);
    if (Array.isArray(payload.gyms)) {
      for (const raw of payload.gyms) {
        if (!raw || typeof raw !== 'object') continue;
        const g = raw as Record<string, unknown>;
        const id = typeof g.id === 'string' ? g.id.trim() : '';
        const name = typeof g.name === 'string' ? g.name.trim() : '';
        if (!id || !name) continue;
        const plates = Array.isArray(g.plate_inventory)
          ? JSON.stringify(normalizePlateInventory(g.plate_inventory))
          : null;
        const barsNorm = Array.isArray(g.bar_inventory) ? normalizeBarInventory(g.bar_inventory) : [];
        const bars = barsNorm.length > 0 ? JSON.stringify(barsNorm) : null;
        const stations = Array.isArray(g.station_presets)
          ? JSON.stringify(normalizeStationPresets(g.station_presets))
          : null;
        const fixedDumbbells = g.fixed_dumbbells ? 1 : 0;
        const createdAt = typeof g.created_at === 'string' && g.created_at ? g.created_at : now;
        upsertGym.run(id, name, plates, bars, stations, fixedDumbbells, createdAt);
        summary.gyms++;
      }
    }

    const upsertProfile = db.prepare(
      `INSERT INTO profiles (id, name, avatar_color, theme, active_gym_id, plate_inventory, bar_inventory, station_presets, nutrition_goals, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         avatar_color = excluded.avatar_color,
         theme = excluded.theme,
         active_gym_id = COALESCE(excluded.active_gym_id, profiles.active_gym_id),
         plate_inventory = excluded.plate_inventory,
         bar_inventory = COALESCE(excluded.bar_inventory, profiles.bar_inventory),
         station_presets = COALESCE(excluded.station_presets, profiles.station_presets),
         nutrition_goals = COALESCE(excluded.nutrition_goals, profiles.nutrition_goals)`
    );

    if (Array.isArray(payload.profiles)) {
      let legacyHomeSignature: string | null = null;
      if (!hasExplicitGyms) {
        const primaryLegacy = payload.profiles.find((raw) => {
          if (!raw || typeof raw !== 'object') return false;
          const p = raw as Record<string, unknown>;
          return (
            Array.isArray(p.plate_inventory) ||
            Array.isArray(p.bar_inventory) ||
            Array.isArray(p.station_presets)
          );
        }) as Record<string, unknown> | undefined;
        if (primaryLegacy) {
          const pPlates = Array.isArray(primaryLegacy.plate_inventory)
            ? JSON.stringify(normalizePlateInventory(primaryLegacy.plate_inventory))
            : null;
          const pBarsNorm = Array.isArray(primaryLegacy.bar_inventory)
            ? normalizeBarInventory(primaryLegacy.bar_inventory)
            : [];
          const pBars = pBarsNorm.length > 0 ? JSON.stringify(pBarsNorm) : null;
          const pStations = Array.isArray(primaryLegacy.station_presets)
            ? JSON.stringify(normalizeStationPresets(primaryLegacy.station_presets))
            : null;
          legacyHomeSignature = `${pPlates ?? ''}|${pBars ?? ''}|${pStations ?? ''}`;
          upsertGym.run(
            'home',
            'Ev Salonu',
            pPlates,
            pBars,
            pStations,
            primaryLegacy.fixed_dumbbells ? 1 : 0,
            typeof primaryLegacy.created_at === 'string' && primaryLegacy.created_at
              ? primaryLegacy.created_at
              : now
          );
        }
      }

      const defaultGymId = ensureDefaultGymId(db);
      for (const raw of payload.profiles) {
        if (!raw || typeof raw !== 'object') continue;
        const p = raw as Record<string, unknown>;
        const id = typeof p.id === 'string' ? p.id.trim() : '';
        const name = typeof p.name === 'string' ? p.name.trim() : '';
        if (!id || !name) continue;
        const color = typeof p.avatar_color === 'string' ? p.avatar_color : '#3b82f6';
        const theme = p.theme === 'dark' ? 'dark' : 'light';
        const plates = Array.isArray(p.plate_inventory)
          ? JSON.stringify(normalizePlateInventory(p.plate_inventory))
          : null;
        const barsNorm = Array.isArray(p.bar_inventory) ? normalizeBarInventory(p.bar_inventory) : [];
        const bars = barsNorm.length > 0 ? JSON.stringify(barsNorm) : null;
        const stations = Array.isArray(p.station_presets)
          ? JSON.stringify(normalizeStationPresets(p.station_presets))
          : null;
        const nutritionGoals =
          p.nutrition_goals && typeof p.nutrition_goals === 'object'
            ? JSON.stringify(normalizeNutritionGoals(p.nutrition_goals))
            : null;
        const createdAt = typeof p.created_at === 'string' && p.created_at ? p.created_at : now;

        let activeGymId = defaultGymId;
        const requestedGymId =
          typeof p.active_gym_id === 'string' && p.active_gym_id.trim()
            ? p.active_gym_id.trim()
            : null;
        if (requestedGymId && db.prepare('SELECT 1 FROM gyms WHERE id = ?').get(requestedGymId)) {
          activeGymId = requestedGymId;
        } else if (!hasExplicitGyms && (plates !== null || bars !== null || stations !== null)) {
          const sig = `${plates ?? ''}|${bars ?? ''}|${stations ?? ''}`;
          if (legacyHomeSignature !== null && sig === legacyHomeSignature) {
            activeGymId = 'home';
          } else {
            activeGymId = `${id}-gym`;
            upsertGym.run(
              activeGymId,
              t('{name} Salonu', { name }),
              plates,
              bars,
              stations,
              p.fixed_dumbbells ? 1 : 0,
              createdAt
            );
          }
        }

        upsertProfile.run(
          id,
          name,
          color,
          theme,
          activeGymId,
          plates,
          bars,
          stations,
          nutritionGoals,
          createdAt
        );
        summary.profiles++;
      }
    }

    const upsertExercise = db.prepare(
      `INSERT INTO exercise_templates
        (id, title, type, primary_muscle_group, secondary_muscle_groups, equipment, is_custom, is_archived, thumbnail_url, video_url, description, instructions, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         type = excluded.type,
         primary_muscle_group = excluded.primary_muscle_group,
         secondary_muscle_groups = excluded.secondary_muscle_groups,
         equipment = excluded.equipment,
         is_custom = excluded.is_custom,
         is_archived = excluded.is_archived,
         thumbnail_url = excluded.thumbnail_url,
         video_url = excluded.video_url,
         description = excluded.description,
         instructions = excluded.instructions`
    );

    if (Array.isArray(payload.exercises)) {
      for (const raw of payload.exercises) {
        if (!raw || typeof raw !== 'object') continue;
        const ex = raw as Record<string, unknown>;
        const id = typeof ex.id === 'string' ? ex.id.trim() : '';
        const title = typeof ex.title === 'string' ? ex.title.trim() : '';
        if (!id || !title) continue;
        upsertExercise.run(
          id,
          title,
          typeof ex.type === 'string' ? ex.type : 'weight_reps',
          typeof ex.primary_muscle_group === 'string' ? ex.primary_muscle_group : 'other',
          JSON.stringify(Array.isArray(ex.secondary_muscle_groups) ? ex.secondary_muscle_groups.map(String) : []),
          typeof ex.equipment === 'string' ? ex.equipment : 'none',
          ex.is_custom ? 1 : 0,
          ex.is_archived ? 1 : 0,
          typeof ex.thumbnail_url === 'string' ? ex.thumbnail_url : null,
          typeof ex.video_url === 'string' ? ex.video_url : null,
          typeof ex.description === 'string' ? ex.description : null,
          JSON.stringify(Array.isArray(ex.instructions) ? ex.instructions.map(String) : []),
          typeof ex.created_at === 'string' && ex.created_at ? ex.created_at : now
        );
        summary.exercises++;
      }
    }

    const upsertRoutine = db.prepare(
      `INSERT INTO routines (id, profile_id, title, notes, sort_order, weekdays, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         profile_id = excluded.profile_id,
         title = excluded.title,
         notes = excluded.notes,
         sort_order = excluded.sort_order,
         weekdays = excluded.weekdays,
         updated_at = excluded.updated_at`
    );
    const deleteRoutineEx = db.prepare('DELETE FROM routine_exercises WHERE routine_id = ?');

    if (Array.isArray(payload.routines)) {
      for (const raw of payload.routines) {
        if (!raw || typeof raw !== 'object') continue;
        const r = raw as Record<string, unknown>;
        const id = typeof r.id === 'string' ? r.id.trim() : '';
        const profileId = typeof r.profile_id === 'string' ? r.profile_id.trim() : '';
        const title = typeof r.title === 'string' ? r.title.trim() : '';
        if (!id || !profileId || !title) continue;
        upsertRoutine.run(
          id,
          profileId,
          title,
          typeof r.notes === 'string' ? r.notes : null,
          Number.isFinite(Number(r.sort_order)) ? Number(r.sort_order) : 0,
          // Backups from before the weekdays field get the same title-based fill-in as the migration.
          JSON.stringify(Array.isArray(r.weekdays) ? normalizeWeekdays(r.weekdays) : weekdaysFromTitle(title)),
          typeof r.created_at === 'string' && r.created_at ? r.created_at : now,
          typeof r.updated_at === 'string' && r.updated_at ? r.updated_at : now
        );
        deleteRoutineEx.run(id);
        if (Array.isArray(r.exercises)) {
          insertRoutineChildren(id, r.exercises as Parameters<typeof insertRoutineChildren>[1]);
        }
        summary.routines++;
      }
    }

    if (Array.isArray(payload.routineVersions) && Array.isArray(payload.routines)) {
      const importedRoutineIds = new Set(
        payload.routines.flatMap((raw) => {
          if (!raw || typeof raw !== 'object') return [];
          const id = (raw as Record<string, unknown>).id;
          return typeof id === 'string' && id.trim() ? [id.trim()] : [];
        })
      );
      const deleteVersions = db.prepare('DELETE FROM routine_versions WHERE routine_id = ?');
      for (const routineId of importedRoutineIds) deleteVersions.run(routineId);

      const insertVersion = db.prepare(
        `INSERT INTO routine_versions (routine_id, version_number, title, exercise_count, snapshot_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?)`
      );
      const fallbackVersionNumbers = new Map<string, number>();
      for (const raw of payload.routineVersions) {
        if (!raw || typeof raw !== 'object') continue;
        const row = raw as Record<string, unknown>;
        const routineId = typeof row.routine_id === 'string' ? row.routine_id.trim() : '';
        if (!routineId || !importedRoutineIds.has(routineId)) continue;
        if (typeof row.snapshot_json !== 'string') {
          throw new Error(t('Yedek dosyasında geçersiz rutin sürüm verisi.'));
        }
        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(row.snapshot_json);
        } catch {
          throw new Error(t('Yedek dosyasında geçersiz rutin sürüm verisi.'));
        }
        const snapshot = routineVersionSnapshotSchema.safeParse(parsedJson);
        if (!snapshot.success) {
          throw new Error(t('Yedek dosyasında geçersiz rutin sürüm verisi.'));
        }
        const requestedVersionNumber = row.version_number;
        const versionNumber =
          typeof requestedVersionNumber === 'number' &&
          Number.isSafeInteger(requestedVersionNumber) &&
          requestedVersionNumber > 0
            ? requestedVersionNumber
            : (fallbackVersionNumbers.get(routineId) ?? 0) + 1;
        fallbackVersionNumbers.set(
          routineId,
          Math.max(fallbackVersionNumbers.get(routineId) ?? 0, versionNumber)
        );
        insertVersion.run(
          routineId,
          versionNumber,
          snapshot.data.title,
          snapshot.data.exercises.length,
          JSON.stringify(snapshot.data),
          typeof row.created_at === 'string' && row.created_at ? row.created_at : now
        );
      }
      for (const routineId of importedRoutineIds) trimRoutineVersions(db, routineId);
    }

    const upsertWorkout = db.prepare(
      `INSERT INTO workouts (id, profile_id, routine_id, title, description, calories_burned, start_time, end_time, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         profile_id = excluded.profile_id,
         routine_id = excluded.routine_id,
         title = excluded.title,
         description = excluded.description,
         calories_burned = excluded.calories_burned,
         start_time = excluded.start_time,
         end_time = excluded.end_time,
         updated_at = excluded.updated_at`
    );
    const deleteWorkoutEx = db.prepare('DELETE FROM workout_exercises WHERE workout_id = ?');
    const checkRoutineExists = db.prepare('SELECT 1 FROM routines WHERE id = ?');

    if (payload.workoutsByProfile && typeof payload.workoutsByProfile === 'object') {
      for (const [fallbackProfileId, list] of Object.entries(payload.workoutsByProfile)) {
        if (!Array.isArray(list)) continue;
        for (const raw of list) {
          if (!raw || typeof raw !== 'object') continue;
          const w = raw as Record<string, unknown>;
          const id = typeof w.id === 'string' ? w.id.trim() : '';
          const profileId =
            typeof w.profile_id === 'string' && w.profile_id.trim()
              ? w.profile_id.trim()
              : fallbackProfileId;
          const title = typeof w.title === 'string' ? w.title.trim() : '';
          const startTime = typeof w.start_time === 'string' ? w.start_time : '';
          const endTime = typeof w.end_time === 'string' ? w.end_time : startTime;
          if (!id || !profileId || !title || !startTime) continue;

          const rawRoutineId =
            typeof w.routine_id === 'string' && w.routine_id.trim() ? w.routine_id.trim() : null;
          const routineId =
            rawRoutineId && checkRoutineExists.get(rawRoutineId) ? rawRoutineId : null;

          upsertWorkout.run(
            id,
            profileId,
            routineId,
            title,
            typeof w.description === 'string' ? w.description : null,
            sanitizeCaloriesBurned(w.calories_burned),
            startTime,
            endTime,
            typeof w.created_at === 'string' && w.created_at ? w.created_at : now,
            typeof w.updated_at === 'string' && w.updated_at ? w.updated_at : now
          );
          deleteWorkoutEx.run(id);
          if (Array.isArray(w.exercises)) {
            insertWorkoutChildren(id, w.exercises as Parameters<typeof insertWorkoutChildren>[1]);
          }
          summary.workouts++;
        }
      }
    }

    const nutCounts = importNutritionBackupDataInTx(db, payload);
    summary.foods = nutCounts.foods;
    summary.measurements = nutCounts.measurements;
    summary.nutritionLogs = nutCounts.nutritionLogs;
    summary.hydrationLogs = nutCounts.hydrationLogs;
    summary.calorieBurnLogs = nutCounts.calorieBurnLogs;
  });

  return summary;
}
