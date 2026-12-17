import crypto from 'node:crypto';
import { getDb, withTransaction, type SqliteDatabase } from './db';
import {
  aggregateRecipeMacros,
  calculateBmr,
  calculateCalibratedMovementCalories,
  calculateDailyMovementCalories,
  calculateFoodMacros,
  computeWeightTrend,
  diffDateKeysDays,
  formatMonthYear,
  formatShortDate,
  getLocalDateKey,
  normalizeNutritionGoals,
  normalizeServings,
  parseNutritionGoals,
  shiftDateKey,
} from './nutrition';
import { ensureSeedFoods } from './seed-foods';
import type {
  BodyMeasurement,
  CalorieBurnLogEntry,
  DailyEnergyBalance,
  DailyNutritionResponse,
  DailyNutritionTotals,
  DailyWorkoutBadge,
  ExternalFoodCandidate,
  FoodCategory,
  FoodItem,
  FoodServing,
  FoodSource,
  HydrationLogEntry,
  MealType,
  MonthlyCorrelationBucket,
  NutritionGoals,
  NutritionLogEntry,
  NutritionWeekReport,
  RecipeFoodItem,
  RecipeIngredientItem,
  WeeklyCorrelationBucket,
  WeightSummary,
} from './types';
import { t, localeTag, foldSearch } from './i18n';

function resolveProfile(db: SqliteDatabase, requestedId?: string | null): string {
  const trimmed = requestedId?.trim();
  if (trimmed) return trimmed;
  const row = db.prepare('SELECT id FROM profiles ORDER BY created_at ASC LIMIT 1').get();
  return row?.id ? String(row.id) : '';
}

function getProfileNutritionGoals(db: SqliteDatabase, profileId: string): NutritionGoals {
  const row = db.prepare('SELECT nutrition_goals FROM profiles WHERE id = ?').get(profileId);
  return parseNutritionGoals(row?.nutrition_goals);
}

function getBmrForDate(
  db: SqliteDatabase,
  profileId: string,
  dateKey: string,
  goals: NutritionGoals
): { bmr: number; weight_kg_used: number; has_weight_measurement: boolean } {
  const weightOnOrBefore = db
    .prepare(
      'SELECT weight_kg FROM body_measurements WHERE profile_id = ? AND date_key <= ? ORDER BY date_key DESC LIMIT 1'
    )
    .get(profileId, dateKey);
  const weightEarliest = !weightOnOrBefore
    ? db
        .prepare(
          'SELECT weight_kg FROM body_measurements WHERE profile_id = ? ORDER BY date_key ASC LIMIT 1'
        )
        .get(profileId)
    : null;
  const weightRow = weightOnOrBefore ?? weightEarliest;
  const weightKgUsed = weightRow ? Number(weightRow.weight_kg) : 75;
  const age = Math.max(14, Math.min(95, new Date().getFullYear() - (goals.birth_year ?? 1995)));

  return {
    bmr: calculateBmr({
      weight_kg: weightKgUsed,
      height_cm: goals.height_cm ?? 178,
      age,
      sex: goals.sex,
    }),
    weight_kg_used: weightKgUsed,
    has_weight_measurement: Boolean(weightRow),
  };
}

function getCalibratedMovementCalories(
  db: SqliteDatabase,
  profileId: string,
  asOfDateKey: string,
  bmr: number
): number | null {
  const windowStart = shiftDateKey(asOfDateKey, -27);
  const intakeRows = db
    .prepare(
      `SELECT date_key, SUM(calories) AS calories
       FROM nutrition_logs
       WHERE profile_id = ? AND date_key BETWEEN ? AND ?
       GROUP BY date_key`
    )
    .all(profileId, windowStart, asOfDateKey)
    .map((row) => ({ date_key: String(row.date_key), calories: Number(row.calories ?? 0) }));
  const weightRows = db
    .prepare(
      `SELECT date_key, weight_kg
       FROM body_measurements
       WHERE profile_id = ? AND date_key BETWEEN ? AND ?
       ORDER BY date_key ASC`
    )
    .all(profileId, windowStart, asOfDateKey)
    .map((row) => ({ date_key: String(row.date_key), weight_kg: Number(row.weight_kg) }));

  const workoutRows = db
    .prepare(
      `SELECT start_time, calories_burned
       FROM workouts
       WHERE profile_id = ? AND start_time >= ? AND start_time <= ?
         AND calories_burned IS NOT NULL`
    )
    .all(
      profileId,
      `${shiftDateKey(windowStart, -1)}T00:00:00`,
      `${shiftDateKey(asOfDateKey, 2)}T23:59:59`
    );
  const workoutCalories = workoutRows.reduce((sum, row) => {
    const localDateKey = getLocalDateKey(new Date(String(row.start_time)));
    if (localDateKey < windowStart || localDateKey > asOfDateKey) return sum;
    return sum + Math.max(0, Number(row.calories_burned ?? 0));
  }, 0);
  const manualBurnRow = db
    .prepare(
      `SELECT COALESCE(SUM(calories), 0) AS calories
       FROM calorie_burn_logs
       WHERE profile_id = ? AND date_key BETWEEN ? AND ?`
    )
    .get(profileId, windowStart, asOfDateKey);

  return calculateCalibratedMovementCalories({
    asOfDateKey,
    bmr,
    intakeRows,
    weightRows,
    exerciseCalories: workoutCalories + Math.max(0, Number(manualBurnRow?.calories ?? 0)),
  });
}

function getMovementCalorieEstimate(
  db: SqliteDatabase,
  profileId: string,
  asOfDateKey: string,
  goals: NutritionGoals,
  bmr: number
): { calories: number; source: 'movement_level' | 'weight_trend' } {
  const calibratedCalories = getCalibratedMovementCalories(db, profileId, asOfDateKey, bmr);
  return calibratedCalories === null
    ? {
        calories: calculateDailyMovementCalories(bmr, goals.daily_movement_level),
        source: 'movement_level',
      }
    : { calories: calibratedCalories, source: 'weight_trend' };
}

function parseServingsJson(raw: unknown): FoodServing[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    return normalizeServings(JSON.parse(raw));
  } catch {
    return [];
  }
}

function mapMeasurementRow(row: Record<string, unknown>): BodyMeasurement {
  return {
    id: Number(row.id),
    profile_id: String(row.profile_id),
    date_key: String(row.date_key),
    weight_kg: Number(row.weight_kg),
    body_fat_pct:
      row.body_fat_pct !== null && row.body_fat_pct !== undefined
        ? Number(row.body_fat_pct)
        : null,
    waist_cm:
      row.waist_cm !== null && row.waist_cm !== undefined ? Number(row.waist_cm) : null,
    notes: row.notes ? String(row.notes) : null,
    measured_at: String(row.measured_at),
    created_at: String(row.created_at),
  };
}

function mapFoodRow(row: Record<string, unknown>): FoodItem {
  return {
    id: String(row.id),
    name: String(row.name),
    brand: row.brand ? String(row.brand) : null,
    barcode: row.barcode ? String(row.barcode) : null,
    category: (String(row.category || 'other') as FoodCategory) || 'other',
    source: (String(row.source || 'custom') as FoodSource) || 'custom',
    base_unit: row.base_unit === 'ml' ? 'ml' : 'g',
    calories_per_100: Number(row.calories_per_100 ?? 0),
    protein_per_100: Number(row.protein_per_100 ?? 0),
    carbs_per_100: Number(row.carbs_per_100 ?? 0),
    fat_per_100: Number(row.fat_per_100 ?? 0),
    fiber_per_100: Number(row.fiber_per_100 ?? 0),
    servings: parseServingsJson(row.servings),
    is_archived: Number(row.is_archived ?? 0) === 1,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function mapNutritionLogRow(row: Record<string, unknown>): NutritionLogEntry {
  const mealRaw = String(row.meal_type || 'breakfast');
  const meal_type: MealType =
    mealRaw === 'breakfast' || mealRaw === 'lunch' || mealRaw === 'dinner' || mealRaw === 'snack'
      ? mealRaw
      : 'snack';
  return {
    id: Number(row.id),
    profile_id: String(row.profile_id),
    date_key: String(row.date_key),
    meal_type,
    food_id: row.food_id ? String(row.food_id) : null,
    food_name: String(row.food_name),
    brand: row.brand ? String(row.brand) : null,
    serving_label: String(row.serving_label || '100 g'),
    serving_qty: Number(row.serving_qty ?? 1),
    grams: Number(row.grams ?? 100),
    calories: Number(row.calories ?? 0),
    protein_g: Number(row.protein_g ?? 0),
    carbs_g: Number(row.carbs_g ?? 0),
    fat_g: Number(row.fat_g ?? 0),
    fiber_g: Number(row.fiber_g ?? 0),
    notes: row.notes ? String(row.notes) : null,
    logged_at: String(row.logged_at),
  };
}

function roundTo(val: number, decimals = 1): number {
  const f = 10 ** decimals;
  return Math.round(val * f) / f;
}

// ---------------- Body Measurements ----------------

export function listBodyMeasurements(profileId?: string, days?: number): WeightSummary {
  const db = getDb();
  const pid = resolveProfile(db, profileId);
  const goals = getProfileNutritionGoals(db, pid);

  const rows = db
    .prepare(
      'SELECT * FROM body_measurements WHERE profile_id = ? ORDER BY date_key ASC, id ASC'
    )
    .all(pid);
  const allMeasurements = rows.map(mapMeasurementRow);
  const fullSummary = computeWeightTrend(allMeasurements, goals.target_weight_kg);

  if (days && Number.isFinite(days) && days > 0 && fullSummary.points.length > 0) {
    const cutoff = shiftDateKey(getLocalDateKey(), -Math.round(days) + 1);
    return {
      ...fullSummary,
      points: fullSummary.points.filter((p) => p.date_key >= cutoff),
    };
  }
  return fullSummary;
}

export function upsertBodyMeasurement(input: {
  profile_id?: string;
  date_key?: string;
  weight_kg: number;
  body_fat_pct?: number | null;
  waist_cm?: number | null;
  notes?: string | null;
  measured_at?: string;
}): BodyMeasurement {
  const db = getDb();
  const pid = resolveProfile(db, input.profile_id);
  const dateKey =
    input.date_key && /^\d{4}-\d{2}-\d{2}$/.test(input.date_key.trim())
      ? input.date_key.trim()
      : getLocalDateKey();
  const weightKg = roundTo(Number(input.weight_kg), 2);
  if (!Number.isFinite(weightKg) || weightKg < 20 || weightKg > 350) {
    throw new Error(t('Geçerli bir kilo değeri girin (20-350 kg).'));
  }
  const bf =
    input.body_fat_pct !== null && input.body_fat_pct !== undefined && Number.isFinite(Number(input.body_fat_pct))
      ? roundTo(Number(input.body_fat_pct), 1)
      : null;
  const waist =
    input.waist_cm !== null && input.waist_cm !== undefined && Number.isFinite(Number(input.waist_cm))
      ? roundTo(Number(input.waist_cm), 1)
      : null;
  const notes = input.notes?.trim() ? input.notes.trim() : null;
  const now = new Date().toISOString();
  const measuredAt = input.measured_at?.trim() || now;

  db.prepare(
    `INSERT INTO body_measurements (profile_id, date_key, weight_kg, body_fat_pct, waist_cm, notes, measured_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(profile_id, date_key) DO UPDATE SET
       weight_kg = excluded.weight_kg,
       body_fat_pct = excluded.body_fat_pct,
       waist_cm = excluded.waist_cm,
       notes = excluded.notes,
       measured_at = excluded.measured_at`
  ).run(pid, dateKey, weightKg, bf, waist, notes, measuredAt, now);

  const row = db
    .prepare('SELECT * FROM body_measurements WHERE profile_id = ? AND date_key = ?')
    .get(pid, dateKey);
  return mapMeasurementRow(row!);
}

export function deleteBodyMeasurement(id: number, profileId?: string): boolean {
  const db = getDb();
  if (profileId?.trim()) {
    const res = db
      .prepare('DELETE FROM body_measurements WHERE id = ? AND profile_id = ?')
      .run(id, profileId.trim());
    return Number(res.changes) > 0;
  }
  const res = db.prepare('DELETE FROM body_measurements WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

// ---------------- Hydration ----------------

export function getDailyHydration(
  profileId?: string,
  dateKey = getLocalDateKey()
): { total_ml: number; entries: HydrationLogEntry[] } {
  const db = getDb();
  const pid = resolveProfile(db, profileId);
  const rows = db
    .prepare(
      'SELECT * FROM hydration_logs WHERE profile_id = ? AND date_key = ? ORDER BY logged_at DESC, id DESC'
    )
    .all(pid, dateKey);
  const entries: HydrationLogEntry[] = rows.map((r) => ({
    id: Number(r.id),
    profile_id: String(r.profile_id),
    date_key: String(r.date_key),
    amount_ml: Number(r.amount_ml),
    logged_at: String(r.logged_at),
  }));
  const total_ml = entries.reduce((sum, e) => sum + e.amount_ml, 0);
  return { total_ml, entries };
}

export function addHydration(input: {
  profile_id?: string;
  date_key?: string;
  amount_ml: number;
}): HydrationLogEntry {
  const db = getDb();
  const pid = resolveProfile(db, input.profile_id);
  const dateKey =
    input.date_key && /^\d{4}-\d{2}-\d{2}$/.test(input.date_key.trim())
      ? input.date_key.trim()
      : getLocalDateKey();
  const amountMl = Math.round(Number(input.amount_ml));
  if (!Number.isFinite(amountMl) || amountMl <= 0 || amountMl > 5000) {
    throw new Error(t('Geçerli bir su miktarı girin (1-5000 ml).'));
  }
  const now = new Date().toISOString();
  const res = db
    .prepare(
      'INSERT INTO hydration_logs (profile_id, date_key, amount_ml, logged_at) VALUES (?, ?, ?, ?)'
    )
    .run(pid, dateKey, amountMl, now);
  const row = db.prepare('SELECT * FROM hydration_logs WHERE id = ?').get(Number(res.lastInsertRowid));
  return {
    id: Number(row!.id),
    profile_id: String(row!.profile_id),
    date_key: String(row!.date_key),
    amount_ml: Number(row!.amount_ml),
    logged_at: String(row!.logged_at),
  };
}

export function deleteHydrationEntry(id: number, profileId?: string): boolean {
  const db = getDb();
  if (profileId?.trim()) {
    const res = db
      .prepare('DELETE FROM hydration_logs WHERE id = ? AND profile_id = ?')
      .run(id, profileId.trim());
    return Number(res.changes) > 0;
  }
  const res = db.prepare('DELETE FROM hydration_logs WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

// ---------------- Manual Calorie Burns ----------------

function mapCalorieBurnRow(r: Record<string, unknown>): CalorieBurnLogEntry {
  return {
    id: Number(r.id),
    profile_id: String(r.profile_id),
    date_key: String(r.date_key),
    title: String(r.title),
    calories: Number(r.calories),
    duration_minutes:
      r.duration_minutes !== null && r.duration_minutes !== undefined
        ? Number(r.duration_minutes)
        : null,
    notes: r.notes ? String(r.notes) : null,
    logged_at: String(r.logged_at),
  };
}

export function getDailyCalorieBurns(
  profileId?: string,
  dateKey = getLocalDateKey()
): { total_calories: number; entries: CalorieBurnLogEntry[] } {
  const db = getDb();
  const pid = resolveProfile(db, profileId);
  const rows = db
    .prepare(
      'SELECT * FROM calorie_burn_logs WHERE profile_id = ? AND date_key = ? ORDER BY logged_at DESC, id DESC'
    )
    .all(pid, dateKey);
  const entries = rows.map(mapCalorieBurnRow);
  const total_calories = entries.reduce((sum, e) => sum + e.calories, 0);
  return { total_calories, entries };
}

export function addCalorieBurn(input: {
  profile_id?: string;
  date_key?: string;
  title: string;
  calories: number;
  duration_minutes?: number | null;
  notes?: string | null;
}): CalorieBurnLogEntry {
  const db = getDb();
  const pid = resolveProfile(db, input.profile_id);
  const dateKey =
    input.date_key && /^\d{4}-\d{2}-\d{2}$/.test(input.date_key.trim())
      ? input.date_key.trim()
      : getLocalDateKey();
  const title = (input.title || '').trim().slice(0, 120);
  if (!title) {
    throw new Error(t('Aktivite adı zorunludur.'));
  }
  const calories = Math.round(Number(input.calories));
  if (!Number.isFinite(calories) || calories < 1 || calories > 10000) {
    throw new Error(t('Geçerli bir kalori değeri girin (1-10000 kcal).'));
  }
  const durationRaw =
    input.duration_minutes !== null &&
    input.duration_minutes !== undefined &&
    Number.isFinite(Number(input.duration_minutes))
      ? Math.round(Number(input.duration_minutes))
      : null;
  const durationMinutes =
    durationRaw !== null && durationRaw >= 1 && durationRaw <= 1440 ? durationRaw : null;
  const notes = input.notes?.trim() ? input.notes.trim() : null;
  const now = new Date().toISOString();

  const res = db
    .prepare(
      'INSERT INTO calorie_burn_logs (profile_id, date_key, title, calories, duration_minutes, notes, logged_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(pid, dateKey, title, calories, durationMinutes, notes, now);

  const row = db
    .prepare('SELECT * FROM calorie_burn_logs WHERE id = ?')
    .get(Number(res.lastInsertRowid));
  return mapCalorieBurnRow(row!);
}

export function deleteCalorieBurnEntry(id: number, profileId?: string): boolean {
  const db = getDb();
  if (profileId?.trim()) {
    const res = db
      .prepare('DELETE FROM calorie_burn_logs WHERE id = ? AND profile_id = ?')
      .run(id, profileId.trim());
    return Number(res.changes) > 0;
  }
  const res = db.prepare('DELETE FROM calorie_burn_logs WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

// ---------------- Foods & Recipes ----------------

export function searchFoods(filters?: {
  q?: string;
  category?: string;
  source?: string;
  includeArchived?: boolean;
  limit?: number;
}): FoodItem[] {
  const db = getDb();
  ensureSeedFoods(db);

  const where: string[] = [];
  const params: unknown[] = [];

  if (!filters?.includeArchived) {
    where.push('is_archived = 0');
  }
  if (filters?.category && filters.category !== 'all') {
    where.push('category = ?');
    params.push(filters.category);
  }
  if (filters?.source && filters.source !== 'all') {
    where.push('source = ?');
    params.push(filters.source);
  }

  const sql = `SELECT * FROM foods ${where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY CASE source WHEN 'recipe' THEN 0 WHEN 'custom' THEN 1 WHEN 'openfoodfacts' THEN 2 ELSE 3 END, name ASC`;
  const rows = db.prepare(sql).all(...params).map(mapFoodRow);

  const needle = foldSearch(filters?.q?.trim() || '');
  let filtered = rows;
  if (needle) {
    const tokens = needle.split(/\s+/).filter(Boolean);
    filtered = rows
      .filter((item) => {
        const hay = foldSearch(`${item.name} ${item.brand ?? ''} ${item.barcode ?? ''}`);
        return tokens.every((t) => hay.includes(t));
      })
      .sort((a, b) => {
        const aName = foldSearch(a.name);
        const bName = foldSearch(b.name);
        const aStarts = aName.startsWith(needle) ? 0 : 1;
        const bStarts = bName.startsWith(needle) ? 0 : 1;
        if (aStarts !== bStarts) return aStarts - bStarts;
        return aName.localeCompare(bName, localeTag());
      });
  }

  const limit = filters?.limit && filters.limit > 0 ? filters.limit : 120;
  return filtered.slice(0, limit);
}

export function getFrequentFoods(
  profileId?: string,
  limit = 30,
  mealType?: MealType
): FoodItem[] {
  const db = getDb();
  ensureSeedFoods(db);
  const pid = resolveProfile(db, profileId);
  const mealFilter = mealType ? ' AND nl.meal_type = ?' : '';
  const servingMealFilter = mealType ? ' AND nl2.meal_type = ?' : '';

  const rows = db
    .prepare(
      `SELECT
        f.*,
        COUNT(nl.id) AS use_count,
        MAX(nl.logged_at) AS last_used_at,
        (
          SELECT nl2.serving_label
          FROM nutrition_logs nl2
          WHERE nl2.profile_id = ? AND nl2.food_id = f.id${servingMealFilter}
          ORDER BY nl2.logged_at DESC, nl2.id DESC
          LIMIT 1
        ) AS last_serving_label,
        (
          SELECT nl2.serving_qty
          FROM nutrition_logs nl2
          WHERE nl2.profile_id = ? AND nl2.food_id = f.id${servingMealFilter}
          ORDER BY nl2.logged_at DESC, nl2.id DESC
          LIMIT 1
        ) AS last_serving_qty,
        (
          SELECT nl2.grams
          FROM nutrition_logs nl2
          WHERE nl2.profile_id = ? AND nl2.food_id = f.id${servingMealFilter}
          ORDER BY nl2.logged_at DESC, nl2.id DESC
          LIMIT 1
        ) AS last_grams
       FROM foods f
       JOIN nutrition_logs nl ON nl.food_id = f.id AND nl.profile_id = ?${mealFilter}
       WHERE f.is_archived = 0
       GROUP BY f.id
       ORDER BY use_count DESC, last_used_at DESC
       LIMIT ?`
    )
    .all(
      pid,
      ...(mealType ? [mealType] : []),
      pid,
      ...(mealType ? [mealType] : []),
      pid,
      ...(mealType ? [mealType] : []),
      pid,
      ...(mealType ? [mealType] : []),
      limit
    );

  return rows.map((r) => ({
    ...mapFoodRow(r),
    use_count: Number(r.use_count ?? 0),
    last_serving_label: r.last_serving_label ? String(r.last_serving_label) : null,
    last_serving_qty:
      r.last_serving_qty !== null && r.last_serving_qty !== undefined
        ? Number(r.last_serving_qty)
        : null,
    last_grams:
      r.last_grams !== null && r.last_grams !== undefined ? Number(r.last_grams) : null,
  }));
}

export function getFoodById(id: string): RecipeFoodItem | null {
  const db = getDb();
  ensureSeedFoods(db);
  const row = db.prepare('SELECT * FROM foods WHERE id = ?').get(id);
  if (!row) return null;
  const food = mapFoodRow(row);
  const itemRows = db
    .prepare('SELECT * FROM recipe_items WHERE recipe_food_id = ? ORDER BY sort_order ASC, id ASC')
    .all(id);
  const items: RecipeIngredientItem[] = itemRows.map((r) => ({
    id: Number(r.id),
    recipe_food_id: String(r.recipe_food_id),
    ingredient_food_id: r.ingredient_food_id ? String(r.ingredient_food_id) : null,
    ingredient_name: String(r.ingredient_name),
    serving_label: String(r.serving_label),
    serving_qty: Number(r.serving_qty),
    grams: Number(r.grams),
    calories: Number(r.calories),
    protein_g: Number(r.protein_g),
    carbs_g: Number(r.carbs_g),
    fat_g: Number(r.fat_g),
    fiber_g: Number(r.fiber_g),
    sort_order: Number(r.sort_order ?? 0),
  }));
  return { ...food, items };
}

export function findFoodByBarcode(barcode: string): FoodItem | null {
  const db = getDb();
  ensureSeedFoods(db);
  const cleaned = barcode.trim();
  if (!cleaned) return null;
  const row = db.prepare('SELECT * FROM foods WHERE barcode = ? AND is_archived = 0 LIMIT 1').get(cleaned);
  return row ? mapFoodRow(row) : null;
}

export function createCustomFood(input: {
  name: string;
  brand?: string | null;
  barcode?: string | null;
  category?: FoodCategory;
  base_unit?: 'g' | 'ml';
  calories_per_100: number;
  protein_per_100: number;
  carbs_per_100: number;
  fat_per_100: number;
  fiber_per_100?: number;
  servings?: FoodServing[];
}): FoodItem {
  const db = getDb();
  ensureSeedFoods(db);
  const name = input.name.trim();
  if (!name) throw new Error(t('Besin adı zorunludur.'));
  const now = new Date().toISOString();
  const id = `custom_${crypto.randomUUID()}`;
  const servings = normalizeServings(input.servings);

  db.prepare(
    `INSERT INTO foods
      (id, name, brand, barcode, category, source, base_unit, calories_per_100, protein_per_100, carbs_per_100, fat_per_100, fiber_per_100, servings, is_archived, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'custom', ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
  ).run(
    id,
    name,
    input.brand?.trim() || null,
    input.barcode?.trim() || null,
    input.category || 'other',
    input.base_unit === 'ml' ? 'ml' : 'g',
    Math.max(0, Number(input.calories_per_100) || 0),
    Math.max(0, Number(input.protein_per_100) || 0),
    Math.max(0, Number(input.carbs_per_100) || 0),
    Math.max(0, Number(input.fat_per_100) || 0),
    Math.max(0, Number(input.fiber_per_100) || 0),
    JSON.stringify(servings),
    now,
    now
  );

  return mapFoodRow(db.prepare('SELECT * FROM foods WHERE id = ?').get(id)!);
}

export function updateFood(
  id: string,
  input: {
    name?: string;
    brand?: string | null;
    barcode?: string | null;
    category?: FoodCategory;
    base_unit?: 'g' | 'ml';
    calories_per_100?: number;
    protein_per_100?: number;
    carbs_per_100?: number;
    fat_per_100?: number;
    fiber_per_100?: number;
    servings?: FoodServing[];
    is_archived?: boolean;
  }
): FoodItem | null {
  const db = getDb();
  ensureSeedFoods(db);
  const existing = db.prepare('SELECT * FROM foods WHERE id = ?').get(id);
  if (!existing) return null;

  const current = mapFoodRow(existing);
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE foods
     SET name = ?, brand = ?, barcode = ?, category = ?, base_unit = ?,
         calories_per_100 = ?, protein_per_100 = ?, carbs_per_100 = ?, fat_per_100 = ?, fiber_per_100 = ?,
         servings = ?, is_archived = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    input.name !== undefined ? input.name.trim() || current.name : current.name,
    input.brand !== undefined ? input.brand?.trim() || null : current.brand,
    input.barcode !== undefined ? input.barcode?.trim() || null : current.barcode,
    input.category ?? current.category,
    input.base_unit ?? current.base_unit,
    input.calories_per_100 !== undefined ? Math.max(0, Number(input.calories_per_100) || 0) : current.calories_per_100,
    input.protein_per_100 !== undefined ? Math.max(0, Number(input.protein_per_100) || 0) : current.protein_per_100,
    input.carbs_per_100 !== undefined ? Math.max(0, Number(input.carbs_per_100) || 0) : current.carbs_per_100,
    input.fat_per_100 !== undefined ? Math.max(0, Number(input.fat_per_100) || 0) : current.fat_per_100,
    input.fiber_per_100 !== undefined ? Math.max(0, Number(input.fiber_per_100) || 0) : current.fiber_per_100,
    JSON.stringify(input.servings !== undefined ? normalizeServings(input.servings) : current.servings),
    input.is_archived !== undefined ? (input.is_archived ? 1 : 0) : current.is_archived ? 1 : 0,
    now,
    id
  );

  return mapFoodRow(db.prepare('SELECT * FROM foods WHERE id = ?').get(id)!);
}

export function archiveOrDeleteFood(id: string): { action: 'deleted' | 'archived' | 'not_found' } {
  const db = getDb();
  ensureSeedFoods(db);
  const existing = db.prepare('SELECT id, source FROM foods WHERE id = ?').get(id);
  if (!existing) return { action: 'not_found' };

  if (String(existing.source) === 'seed') {
    db.prepare('UPDATE foods SET is_archived = 1, updated_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      id
    );
    return { action: 'archived' };
  }

  const logRef = db.prepare('SELECT 1 FROM nutrition_logs WHERE food_id = ? LIMIT 1').get(id);
  const recipeRef = db.prepare('SELECT 1 FROM recipe_items WHERE ingredient_food_id = ? LIMIT 1').get(id);
  if (logRef || recipeRef) {
    db.prepare('UPDATE foods SET is_archived = 1, updated_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      id
    );
    return { action: 'archived' };
  }

  db.prepare('DELETE FROM foods WHERE id = ?').run(id);
  return { action: 'deleted' };
}

export function upsertCachedExternalFood(candidate: ExternalFoodCandidate): FoodItem {
  const db = getDb();
  ensureSeedFoods(db);

  const cleanBarcode = candidate.barcode?.trim() || null;
  if (cleanBarcode) {
    const existingByBarcode = db.prepare('SELECT * FROM foods WHERE barcode = ? LIMIT 1').get(cleanBarcode);
    if (existingByBarcode) {
      db.prepare('UPDATE foods SET is_archived = 0, updated_at = ? WHERE id = ?').run(
        new Date().toISOString(),
        String(existingByBarcode.id)
      );
      return mapFoodRow(db.prepare('SELECT * FROM foods WHERE id = ?').get(String(existingByBarcode.id))!);
    }
  }

  const slug = cleanBarcode
    ? `off_${cleanBarcode}`
    : `off_${crypto.createHash('sha1').update(`${candidate.name}|${candidate.brand ?? ''}`).digest('hex').slice(0, 12)}`;
  const now = new Date().toISOString();
  const servings = normalizeServings(candidate.servings);

  db.prepare(
    `INSERT INTO foods
      (id, name, brand, barcode, category, source, base_unit, calories_per_100, protein_per_100, carbs_per_100, fat_per_100, fiber_per_100, servings, is_archived, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'openfoodfacts', ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       brand = excluded.brand,
       calories_per_100 = excluded.calories_per_100,
       protein_per_100 = excluded.protein_per_100,
       carbs_per_100 = excluded.carbs_per_100,
       fat_per_100 = excluded.fat_per_100,
       fiber_per_100 = excluded.fiber_per_100,
       servings = excluded.servings,
       is_archived = 0,
       updated_at = excluded.updated_at`
  ).run(
    slug,
    candidate.name.trim(),
    candidate.brand?.trim() || null,
    cleanBarcode,
    candidate.category || 'snack',
    candidate.base_unit === 'ml' ? 'ml' : 'g',
    Math.max(0, Number(candidate.calories_per_100) || 0),
    Math.max(0, Number(candidate.protein_per_100) || 0),
    Math.max(0, Number(candidate.carbs_per_100) || 0),
    Math.max(0, Number(candidate.fat_per_100) || 0),
    Math.max(0, Number(candidate.fiber_per_100) || 0),
    JSON.stringify(servings),
    now,
    now
  );

  return mapFoodRow(db.prepare('SELECT * FROM foods WHERE id = ?').get(slug)!);
}

export function createOrUpdateRecipe(input: {
  id?: string;
  name: string;
  portions?: number;
  category?: FoodCategory;
  items: Array<{
    ingredient_food_id?: string | null;
    ingredient_name: string;
    serving_label?: string;
    serving_qty?: number;
    grams: number;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    fiber_g?: number;
  }>;
}): RecipeFoodItem {
  const db = getDb();
  ensureSeedFoods(db);

  const name = input.name.trim();
  if (!name) throw new Error(t('Tarif adı zorunludur.'));
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new Error(t('Tarife en az bir malzeme ekleyin.'));
  }

  const normalizedItems = input.items.map((it) => ({
    ingredient_food_id: it.ingredient_food_id || null,
    ingredient_name: it.ingredient_name.trim() || t('Malzeme'),
    serving_label: it.serving_label?.trim() || `${roundTo(Number(it.grams) || 0, 1)} g`,
    serving_qty: Number(it.serving_qty) > 0 ? Number(it.serving_qty) : 1,
    grams: Math.max(1, roundTo(Number(it.grams) || 0, 1)),
    calories: Math.max(0, Number(it.calories) || 0),
    protein_g: Math.max(0, Number(it.protein_g) || 0),
    carbs_g: Math.max(0, Number(it.carbs_g) || 0),
    fat_g: Math.max(0, Number(it.fat_g) || 0),
    fiber_g: Math.max(0, Number(it.fiber_g) || 0),
  }));

  const agg = aggregateRecipeMacros(normalizedItems);
  const portions = Math.max(1, Math.min(50, Math.round(Number(input.portions) || 1)));
  const perPortionGrams = roundTo(agg.total_grams / portions, 1);

  const servings: FoodServing[] = [];
  if (portions > 1) {
    servings.push({ label: t('1 porsiyon (1/{n} tarif)', { n: portions }), grams: perPortionGrams });
    servings.push({ label: t('Tüm tarif ({n} porsiyon)', { n: portions }), grams: agg.total_grams });
  } else {
    servings.push({ label: t('1 porsiyon (Tüm tarif)'), grams: agg.total_grams });
  }

  const now = new Date().toISOString();
  const recipeId = input.id?.trim() || `recipe_${crypto.randomUUID()}`;

  withTransaction(db, () => {
    db.prepare(
      `INSERT INTO foods
        (id, name, brand, barcode, category, source, base_unit, calories_per_100, protein_per_100, carbs_per_100, fat_per_100, fiber_per_100, servings, is_archived, created_at, updated_at)
       VALUES (?, ?, NULL, NULL, ?, 'recipe', 'g', ?, ?, ?, ?, ?, ?, 0, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         category = excluded.category,
         calories_per_100 = excluded.calories_per_100,
         protein_per_100 = excluded.protein_per_100,
         carbs_per_100 = excluded.carbs_per_100,
         fat_per_100 = excluded.fat_per_100,
         fiber_per_100 = excluded.fiber_per_100,
         servings = excluded.servings,
         is_archived = 0,
         updated_at = excluded.updated_at`
    ).run(
      recipeId,
      name,
      input.category || 'meal',
      agg.calories_per_100,
      agg.protein_per_100,
      agg.carbs_per_100,
      agg.fat_per_100,
      agg.fiber_per_100,
      JSON.stringify(servings),
      now,
      now
    );

    db.prepare('DELETE FROM recipe_items WHERE recipe_food_id = ?').run(recipeId);
    const ins = db.prepare(
      `INSERT INTO recipe_items
        (recipe_food_id, ingredient_food_id, ingredient_name, serving_label, serving_qty, grams, calories, protein_g, carbs_g, fat_g, fiber_g, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    normalizedItems.forEach((item, idx) => {
      ins.run(
        recipeId,
        item.ingredient_food_id,
        item.ingredient_name,
        item.serving_label,
        item.serving_qty,
        item.grams,
        item.calories,
        item.protein_g,
        item.carbs_g,
        item.fat_g,
        item.fiber_g,
        idx
      );
    });
  });

  return getFoodById(recipeId)!;
}

// ---------------- Daily Nutrition Logs ----------------

export function getDailyNutrition(profileId?: string, dateKey = getLocalDateKey()): DailyNutritionResponse {
  const db = getDb();
  const pid = resolveProfile(db, profileId);
  const goals = getProfileNutritionGoals(db, pid);

  const rows = db
    .prepare(
      'SELECT * FROM nutrition_logs WHERE profile_id = ? AND date_key = ? ORDER BY logged_at ASC, id ASC'
    )
    .all(pid, dateKey);

  const meals: Record<MealType, NutritionLogEntry[]> = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snack: [],
  };

  const totals: DailyNutritionTotals = {
    calories: 0,
    protein_g: 0,
    carbs_g: 0,
    fat_g: 0,
    fiber_g: 0,
  };

  for (const r of rows) {
    const entry = mapNutritionLogRow(r);
    meals[entry.meal_type].push(entry);
    totals.calories += entry.calories;
    totals.protein_g += entry.protein_g;
    totals.carbs_g += entry.carbs_g;
    totals.fat_g += entry.fat_g;
    totals.fiber_g += entry.fiber_g;
  }

  totals.calories = Math.round(totals.calories);
  totals.protein_g = roundTo(totals.protein_g, 1);
  totals.carbs_g = roundTo(totals.carbs_g, 1);
  totals.fat_g = roundTo(totals.fat_g, 1);
  totals.fiber_g = roundTo(totals.fiber_g, 1);

  const hydration = getDailyHydration(pid, dateKey);
  const hydrationRecent =
    db
      .prepare('SELECT 1 FROM hydration_logs WHERE profile_id = ? AND date_key >= ? LIMIT 1')
      .get(pid, shiftDateKey(getLocalDateKey(), -30)) !== undefined;

  // Match workouts completed on that local date
  const prevDay = shiftDateKey(dateKey, -1);
  const nextDay = shiftDateKey(dateKey, 2);
  const wRows = db
    .prepare(
      `SELECT id, title, calories_burned, start_time, end_time
       FROM workouts
       WHERE profile_id = ? AND start_time >= ? AND start_time <= ?
       ORDER BY start_time ASC`
    )
    .all(pid, `${prevDay}T00:00:00`, `${nextDay}T23:59:59`);

  const volStmt = db.prepare(
    `SELECT COALESCE(SUM(CASE WHEN ws.completed = 1 AND ws.weight_kg IS NOT NULL AND ws.reps IS NOT NULL THEN ws.weight_kg * ws.reps ELSE 0 END), 0) AS vol
     FROM workout_sets ws
     JOIN workout_exercises we ON we.id = ws.workout_exercise_id
     WHERE we.workout_id = ?`
  );

  const workouts: DailyWorkoutBadge[] = [];
  for (const w of wRows) {
    const startDt = new Date(String(w.start_time));
    const localKey = getLocalDateKey(startDt);
    if (localKey !== dateKey) continue;
    const endDt = new Date(String(w.end_time));
    const durationMin = Math.max(0, Math.round((endDt.getTime() - startDt.getTime()) / 60000));
    const volRow = volStmt.get(String(w.id));
    workouts.push({
      id: String(w.id),
      title: String(w.title),
      duration_minutes: durationMin,
      total_volume_kg: Math.round(Number(volRow?.vol ?? 0)),
      calories_burned:
        w.calories_burned !== null && w.calories_burned !== undefined
          ? Number(w.calories_burned)
          : null,
    });
  }

  const burnData = getDailyCalorieBurns(pid, dateKey);

  const bmrData = getBmrForDate(db, pid, dateKey, goals);
  const bmr = bmrData.bmr;
  const movementEstimate = getMovementCalorieEstimate(
    db,
    pid,
    shiftDateKey(dateKey, -1),
    goals,
    bmr
  );
  const workoutCalories = workouts.reduce(
    (sum, w) => sum + (w.calories_burned && w.calories_burned > 0 ? w.calories_burned : 0),
    0
  );
  const manualBurnCalories = burnData.total_calories;
  const exerciseCalories = workoutCalories + manualBurnCalories;

  const energy_balance: DailyEnergyBalance = {
    bmr,
    sedentary_bmr: Math.round(bmr * 1.2),
    movement_calories: movementEstimate.calories,
    base_burn_calories: bmr + movementEstimate.calories,
    calorie_estimate_source: movementEstimate.source,
    weight_kg_used: bmrData.weight_kg_used,
    has_weight_measurement: bmrData.has_weight_measurement,
    workout_calories: workoutCalories,
    manual_burn_calories: manualBurnCalories,
    exercise_calories: exerciseCalories,
  };

  return {
    date_key: dateKey,
    goals,
    totals,
    meals,
    hydration_ml: hydration.total_ml,
    hydration_entries: hydration.entries,
    hydration_recent: hydrationRecent,
    workouts,
    burn_entries: burnData.entries,
    energy_balance,
  };
}

export function addNutritionLog(input: {
  profile_id?: string;
  date_key?: string;
  meal_type?: MealType;
  food_id?: string | null;
  food_name?: string;
  brand?: string | null;
  serving_label?: string;
  serving_qty?: number;
  grams?: number;
  calories?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  fiber_g?: number;
  notes?: string | null;
}): NutritionLogEntry {
  const db = getDb();
  ensureSeedFoods(db);
  const pid = resolveProfile(db, input.profile_id);
  const dateKey =
    input.date_key && /^\d{4}-\d{2}-\d{2}$/.test(input.date_key.trim())
      ? input.date_key.trim()
      : getLocalDateKey();
  const mealType: MealType =
    input.meal_type === 'breakfast' ||
    input.meal_type === 'lunch' ||
    input.meal_type === 'dinner' ||
    input.meal_type === 'snack'
      ? input.meal_type
      : 'breakfast';

  let foodId: string | null = input.food_id?.trim() || null;
  let foodName = input.food_name?.trim() || '';
  let brand = input.brand?.trim() || null;
  let servingLabel = input.serving_label?.trim() || '100 g';
  let servingQty = Number(input.serving_qty) > 0 ? roundTo(Number(input.serving_qty), 2) : 1;
  let grams = Number(input.grams) > 0 ? roundTo(Number(input.grams), 1) : 100;
  let calories = Math.max(0, Number(input.calories) || 0);
  let protein = Math.max(0, Number(input.protein_g) || 0);
  let carbs = Math.max(0, Number(input.carbs_g) || 0);
  let fat = Math.max(0, Number(input.fat_g) || 0);
  let fiber = Math.max(0, Number(input.fiber_g) || 0);

  if (foodId) {
    const foodRow = db.prepare('SELECT * FROM foods WHERE id = ?').get(foodId);
    if (!foodRow) {
      throw new Error(t('Seçilen besin bulunamadı.'));
    }
    const food = mapFoodRow(foodRow);
    foodName = foodName || food.name;
    brand = brand ?? food.brand;

    if (input.grams && Number(input.grams) > 0) {
      grams = roundTo(Number(input.grams), 1);
    } else if (input.serving_label) {
      const matched = food.servings.find(
        (s) => foldSearch(s.label) === foldSearch(input.serving_label!.trim())
      );
      if (matched) {
        grams = roundTo(matched.grams * servingQty, 1);
      }
    }

    if (input.calories === undefined) {
      const calc = calculateFoodMacros(food, grams);
      calories = calc.calories;
      protein = calc.protein_g;
      carbs = calc.carbs_g;
      fat = calc.fat_g;
      fiber = calc.fiber_g;
    }
  } else {
    foodId = null;
    if (!foodName) {
      foodName = t('Hızlı Kalori Girişi');
    }
    if (!input.serving_label) {
      servingLabel = '1 porsiyon';
    }
    if (!input.grams) {
      grams = 100;
    }
  }

  const now = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO nutrition_logs
        (profile_id, date_key, meal_type, food_id, food_name, brand, serving_label, serving_qty, grams, calories, protein_g, carbs_g, fat_g, fiber_g, notes, logged_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      pid,
      dateKey,
      mealType,
      foodId,
      foodName,
      brand,
      servingLabel,
      servingQty,
      grams,
      Math.round(calories * 10) / 10,
      roundTo(protein, 1),
      roundTo(carbs, 1),
      roundTo(fat, 1),
      roundTo(fiber, 1),
      input.notes?.trim() || null,
      now
    );

  return mapNutritionLogRow(
    db.prepare('SELECT * FROM nutrition_logs WHERE id = ?').get(Number(res.lastInsertRowid))!
  );
}

export function updateNutritionLog(
  id: number,
  profileId: string | undefined,
  patch: {
    meal_type?: MealType;
    serving_label?: string;
    serving_qty?: number;
    grams?: number;
    calories?: number;
    protein_g?: number;
    carbs_g?: number;
    fat_g?: number;
    fiber_g?: number;
    notes?: string | null;
  }
): NutritionLogEntry | null {
  const db = getDb();
  const row = profileId?.trim()
    ? db.prepare('SELECT * FROM nutrition_logs WHERE id = ? AND profile_id = ?').get(id, profileId.trim())
    : db.prepare('SELECT * FROM nutrition_logs WHERE id = ?').get(id);
  if (!row) return null;

  const current = mapNutritionLogRow(row);
  const nextMeal: MealType = patch.meal_type ?? current.meal_type;
  const nextQty = patch.serving_qty !== undefined && patch.serving_qty > 0 ? roundTo(patch.serving_qty, 2) : current.serving_qty;
  const nextLabel = patch.serving_label !== undefined ? patch.serving_label.trim() || current.serving_label : current.serving_label;
  const nextGrams = patch.grams !== undefined && patch.grams > 0 ? roundTo(patch.grams, 1) : current.grams;

  let calories = patch.calories !== undefined ? Math.max(0, Number(patch.calories)) : current.calories;
  let protein = patch.protein_g !== undefined ? Math.max(0, Number(patch.protein_g)) : current.protein_g;
  let carbs = patch.carbs_g !== undefined ? Math.max(0, Number(patch.carbs_g)) : current.carbs_g;
  let fat = patch.fat_g !== undefined ? Math.max(0, Number(patch.fat_g)) : current.fat_g;
  let fiber = patch.fiber_g !== undefined ? Math.max(0, Number(patch.fiber_g)) : current.fiber_g;

  if (
    patch.grams !== undefined &&
    patch.calories === undefined &&
    current.grams > 0
  ) {
    if (current.food_id) {
      const fRow = db.prepare('SELECT * FROM foods WHERE id = ?').get(current.food_id);
      if (fRow) {
        const calc = calculateFoodMacros(mapFoodRow(fRow), nextGrams);
        calories = calc.calories;
        protein = calc.protein_g;
        carbs = calc.carbs_g;
        fat = calc.fat_g;
        fiber = calc.fiber_g;
      } else {
        const scale = nextGrams / current.grams;
        calories = Math.round(current.calories * scale);
        protein = roundTo(current.protein_g * scale, 1);
        carbs = roundTo(current.carbs_g * scale, 1);
        fat = roundTo(current.fat_g * scale, 1);
        fiber = roundTo(current.fiber_g * scale, 1);
      }
    } else {
      const scale = nextGrams / current.grams;
      calories = Math.round(current.calories * scale);
      protein = roundTo(current.protein_g * scale, 1);
      carbs = roundTo(current.carbs_g * scale, 1);
      fat = roundTo(current.fat_g * scale, 1);
      fiber = roundTo(current.fiber_g * scale, 1);
    }
  }

  db.prepare(
    `UPDATE nutrition_logs
     SET meal_type = ?, serving_label = ?, serving_qty = ?, grams = ?,
         calories = ?, protein_g = ?, carbs_g = ?, fat_g = ?, fiber_g = ?, notes = ?
     WHERE id = ?`
  ).run(
    nextMeal,
    nextLabel,
    nextQty,
    nextGrams,
    Math.round(calories * 10) / 10,
    roundTo(protein, 1),
    roundTo(carbs, 1),
    roundTo(fat, 1),
    roundTo(fiber, 1),
    patch.notes !== undefined ? patch.notes?.trim() || null : current.notes,
    id
  );

  return mapNutritionLogRow(db.prepare('SELECT * FROM nutrition_logs WHERE id = ?').get(id)!);
}

export function deleteNutritionLog(id: number, profileId?: string): boolean {
  const db = getDb();
  if (profileId?.trim()) {
    const res = db
      .prepare('DELETE FROM nutrition_logs WHERE id = ? AND profile_id = ?')
      .run(id, profileId.trim());
    return Number(res.changes) > 0;
  }
  const res = db.prepare('DELETE FROM nutrition_logs WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function copyNutritionDayOrMeal(input: {
  profile_id?: string;
  from_date: string;
  to_date: string;
  meal_type?: MealType;
}): { copied: number } {
  const db = getDb();
  const pid = resolveProfile(db, input.profile_id);
  const fromDate = input.from_date.trim();
  const toDate = input.to_date.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDate) || !/^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
    throw new Error(t('Geçersiz tarih formatı.'));
  }

  const rows = input.meal_type
    ? db
        .prepare(
          'SELECT * FROM nutrition_logs WHERE profile_id = ? AND date_key = ? AND meal_type = ? ORDER BY id ASC'
        )
        .all(pid, fromDate, input.meal_type)
    : db
        .prepare(
          'SELECT * FROM nutrition_logs WHERE profile_id = ? AND date_key = ? ORDER BY id ASC'
        )
        .all(pid, fromDate);

  if (rows.length === 0) return { copied: 0 };

  const now = new Date().toISOString();
  withTransaction(db, () => {
    const ins = db.prepare(
      `INSERT INTO nutrition_logs
        (profile_id, date_key, meal_type, food_id, food_name, brand, serving_label, serving_qty, grams, calories, protein_g, carbs_g, fat_g, fiber_g, notes, logged_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const r of rows) {
      ins.run(
        pid,
        toDate,
        String(r.meal_type),
        r.food_id ? String(r.food_id) : null,
        String(r.food_name),
        r.brand ? String(r.brand) : null,
        String(r.serving_label),
        Number(r.serving_qty),
        Number(r.grams),
        Number(r.calories),
        Number(r.protein_g),
        Number(r.carbs_g),
        Number(r.fat_g),
        Number(r.fiber_g),
        r.notes ? String(r.notes) : null,
        now
      );
    }
  });

  return { copied: rows.length };
}

// ---------------- Weekly Calorie & Weight Correlation ----------------

const KCAL_PER_KG = 7700;

function getMondayKey(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00`);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return getLocalDateKey(d);
}

export function getNutritionWeekReport(
  profileId?: string,
  selectedDateKey = getLocalDateKey()
): NutritionWeekReport {
  const db = getDb();
  const resolvedProfileId = resolveProfile(db, profileId);
  const goals = getProfileNutritionGoals(db, resolvedProfileId);
  const weekStart = getMondayKey(selectedDateKey);
  const weekEnd = shiftDateKey(weekStart, 6);
  const rows = db
    .prepare(
      `SELECT date_key, COUNT(*) AS entry_count,
              SUM(calories) AS calories,
              SUM(protein_g) AS protein_g,
              SUM(carbs_g) AS carbs_g,
              SUM(fat_g) AS fat_g
       FROM nutrition_logs
       WHERE profile_id = ? AND date_key BETWEEN ? AND ?
       GROUP BY date_key`
    )
    .all(resolvedProfileId, weekStart, weekEnd);
  const totalsByDate = new Map(
    rows.map((row) => [
      String(row.date_key),
      {
        has_logs: Number(row.entry_count) > 0,
        calories: Math.round(Number(row.calories ?? 0)),
        protein_g: roundTo(Number(row.protein_g ?? 0)),
        carbs_g: roundTo(Number(row.carbs_g ?? 0)),
        fat_g: roundTo(Number(row.fat_g ?? 0)),
      },
    ])
  );

  const burnRows = db
    .prepare(
      `SELECT date_key, COALESCE(SUM(calories), 0) AS calories
       FROM calorie_burn_logs
       WHERE profile_id = ? AND date_key BETWEEN ? AND ?
       GROUP BY date_key`
    )
    .all(resolvedProfileId, weekStart, weekEnd);
  const manualBurnByDate = new Map(
    burnRows.map((row) => [String(row.date_key), Math.round(Number(row.calories ?? 0))])
  );

  const workoutRows = db
    .prepare(
      `SELECT start_time, calories_burned
       FROM workouts
       WHERE profile_id = ? AND start_time >= ? AND start_time <= ?
         AND calories_burned IS NOT NULL`
    )
    .all(
      resolvedProfileId,
      `${shiftDateKey(weekStart, -1)}T00:00:00`,
      `${shiftDateKey(weekEnd, 2)}T23:59:59`
    );
  const workoutBurnByDate = new Map<string, number>();
  for (const row of workoutRows) {
    const localKey = getLocalDateKey(new Date(String(row.start_time)));
    if (localKey < weekStart || localKey > weekEnd) continue;
    const cals = Math.round(Number(row.calories_burned ?? 0));
    workoutBurnByDate.set(localKey, (workoutBurnByDate.get(localKey) ?? 0) + cals);
  }

  const calibrationEndDate = shiftDateKey(weekStart, -1);
  const calibrationBmr = getBmrForDate(db, resolvedProfileId, calibrationEndDate, goals).bmr;
  const movementEstimate = getMovementCalorieEstimate(
    db,
    resolvedProfileId,
    calibrationEndDate,
    goals,
    calibrationBmr
  );

  const days = Array.from({ length: 7 }, (_, index) => {
    const dateKey = shiftDateKey(weekStart, index);
    const totals = totalsByDate.get(dateKey) ?? {
      has_logs: false,
      calories: 0,
      protein_g: 0,
      carbs_g: 0,
      fat_g: 0,
    };
    const workoutCalories = workoutBurnByDate.get(dateKey) ?? 0;
    const manualBurnCalories = manualBurnByDate.get(dateKey) ?? 0;
    const bmrCalories = getBmrForDate(db, resolvedProfileId, dateKey, goals).bmr;
    const burnedCalories =
      bmrCalories + movementEstimate.calories + workoutCalories + manualBurnCalories;
    return {
      date_key: dateKey,
      ...totals,
      bmr_calories: bmrCalories,
      movement_calories: movementEstimate.calories,
      workout_calories: workoutCalories,
      manual_burn_calories: manualBurnCalories,
      burned_calories: burnedCalories,
      net_calories: totals.has_logs ? totals.calories - burnedCalories : null,
    };
  });
  const loggedDays = days.filter((day) => day.has_logs);
  const average = (field: 'calories' | 'protein_g' | 'carbs_g' | 'fat_g') =>
    loggedDays.length === 0
      ? null
      : field === 'calories'
        ? Math.round(loggedDays.reduce((sum, day) => sum + day[field], 0) / loggedDays.length)
        : roundTo(loggedDays.reduce((sum, day) => sum + day[field], 0) / loggedDays.length);

  const hasLoggedDays = loggedDays.length > 0;
  const totalIntake = loggedDays.reduce((sum, day) => sum + day.calories, 0);
  const totalBurned = loggedDays.reduce((sum, day) => sum + day.burned_calories, 0);
  const totalDeficit = hasLoggedDays ? totalIntake - totalBurned : null;
  const estimatedWeightChangeKg =
    totalDeficit === null ? null : roundTo(totalDeficit / KCAL_PER_KG, 2);

  return {
    week_start: weekStart,
    week_end: weekEnd,
    days,
    days_logged: loggedDays.length,
    avg_calories: average('calories'),
    avg_protein_g: average('protein_g'),
    avg_carbs_g: average('carbs_g'),
    avg_fat_g: average('fat_g'),
    total_intake_calories: hasLoggedDays ? totalIntake : null,
    total_burned_calories: hasLoggedDays ? totalBurned : null,
    total_deficit_calories: totalDeficit,
    estimated_weight_change_kg: estimatedWeightChangeKg,
    calorie_estimate_source: movementEstimate.source,
    goals,
  };
}

export function getNutritionWeeklyCorrelation(
  profileId?: string,
  weeks = 4
): WeeklyCorrelationBucket[] {
  const db = getDb();
  const pid = resolveProfile(db, profileId);
  const goals = getProfileNutritionGoals(db, pid);
  const weekCount = Math.max(1, Math.min(12, Math.round(weeks)));

  const todayKey = getLocalDateKey();
  const currentMonday = getMondayKey(todayKey);
  const startMonday = shiftDateKey(currentMonday, -(weekCount - 1) * 7);

  const logRows = db
    .prepare(
      `SELECT date_key,
              SUM(calories) AS kcal,
              SUM(protein_g) AS pro,
              SUM(carbs_g) AS carb,
              SUM(fat_g) AS fat
       FROM nutrition_logs
       WHERE profile_id = ? AND date_key >= ?
       GROUP BY date_key`
    )
    .all(pid, startMonday);

  const hydRows = db
    .prepare(
      `SELECT date_key, SUM(amount_ml) AS ml
       FROM hydration_logs
       WHERE profile_id = ? AND date_key >= ?
       GROUP BY date_key`
    )
    .all(pid, startMonday);

  const burnRows = db
    .prepare(
      `SELECT date_key, COALESCE(SUM(calories), 0) AS calories
       FROM calorie_burn_logs
       WHERE profile_id = ? AND date_key BETWEEN ? AND ?
       GROUP BY date_key`
    )
    .all(pid, startMonday, todayKey);
  const manualBurnByDate = new Map(
    burnRows.map((row) => [String(row.date_key), Math.round(Number(row.calories ?? 0))])
  );

  const workoutRows = db
    .prepare(
      `SELECT start_time, calories_burned
       FROM workouts
       WHERE profile_id = ? AND start_time >= ? AND start_time <= ?
         AND calories_burned IS NOT NULL`
    )
    .all(
      pid,
      `${shiftDateKey(startMonday, -1)}T00:00:00`,
      `${shiftDateKey(todayKey, 2)}T23:59:59`
    );
  const workoutBurnByDate = new Map<string, number>();
  for (const row of workoutRows) {
    const localKey = getLocalDateKey(new Date(String(row.start_time)));
    if (localKey < startMonday || localKey > todayKey) continue;
    const cals = Math.round(Number(row.calories_burned ?? 0));
    workoutBurnByDate.set(localKey, (workoutBurnByDate.get(localKey) ?? 0) + cals);
  }

  const weightSummary = listBodyMeasurements(pid);
  const allWeightPoints = weightSummary.points;

  const dayMap = new Map<string, { kcal: number; pro: number; carb: number; fat: number }>();
  for (const r of logRows) {
    dayMap.set(String(r.date_key), {
      kcal: Number(r.kcal ?? 0),
      pro: Number(r.pro ?? 0),
      carb: Number(r.carb ?? 0),
      fat: Number(r.fat ?? 0),
    });
  }

  const hydMap = new Map<string, number>();
  for (const r of hydRows) {
    hydMap.set(String(r.date_key), Number(r.ml ?? 0));
  }

  const buckets: WeeklyCorrelationBucket[] = [];
  for (let w = 0; w < weekCount; w++) {
    const weekStart = shiftDateKey(startMonday, w * 7);
    const weekEnd = shiftDateKey(weekStart, 6);
    const label = `${formatShortDate(weekStart)} - ${formatShortDate(weekEnd)}`;

    const calibrationEndDate = shiftDateKey(weekStart, -1);
    const calibrationBmr = getBmrForDate(db, pid, calibrationEndDate, goals).bmr;
    const movementEstimate = getMovementCalorieEstimate(
      db,
      pid,
      calibrationEndDate,
      goals,
      calibrationBmr
    );

    const weekDays: Array<{
      kcal: number;
      pro: number;
      carb: number;
      fat: number;
      burned: number;
    }> = [];
    const weekHyd: number[] = [];

    for (let d = 0; d < 7; d++) {
      const k = shiftDateKey(weekStart, d);
      if (k > todayKey) break;
      const entry = dayMap.get(k);
      if (entry && entry.kcal > 0) {
        const bmrCalories = getBmrForDate(db, pid, k, goals).bmr;
        const workoutCalories = workoutBurnByDate.get(k) ?? 0;
        const manualBurnCalories = manualBurnByDate.get(k) ?? 0;
        const burned =
          bmrCalories + movementEstimate.calories + workoutCalories + manualBurnCalories;
        weekDays.push({
          ...entry,
          kcal: Math.round(entry.kcal),
          burned,
        });
      }
      const h = hydMap.get(k);
      if (h && h > 0) {
        weekHyd.push(h);
      }
    }

    const daysLogged = weekDays.length;
    const hasLoggedDays = daysLogged > 0;
    const totalIntakeCalories = hasLoggedDays
      ? weekDays.reduce((s, x) => s + x.kcal, 0)
      : null;
    const totalBurnedCalories = hasLoggedDays
      ? weekDays.reduce((s, x) => s + x.burned, 0)
      : null;
    const totalDeficitCalories =
      totalIntakeCalories !== null && totalBurnedCalories !== null
        ? totalIntakeCalories - totalBurnedCalories
        : null;
    const avgBurnedCalories =
      hasLoggedDays && totalBurnedCalories !== null
        ? Math.round(totalBurnedCalories / daysLogged)
        : null;
    const estimatedWeightChangeKg =
      totalDeficitCalories === null
        ? null
        : roundTo(totalDeficitCalories / KCAL_PER_KG, 2);

    const avgCalories =
      hasLoggedDays && totalIntakeCalories !== null
        ? Math.round(totalIntakeCalories / daysLogged)
        : 0;
    const avgProtein =
      daysLogged > 0
        ? roundTo(weekDays.reduce((s, x) => s + x.pro, 0) / daysLogged, 1)
        : 0;
    const avgCarbs =
      daysLogged > 0
        ? roundTo(weekDays.reduce((s, x) => s + x.carb, 0) / daysLogged, 1)
        : 0;
    const avgFat =
      daysLogged > 0
        ? roundTo(weekDays.reduce((s, x) => s + x.fat, 0) / daysLogged, 1)
        : 0;
    const avgWater =
      weekHyd.length > 0 ? Math.round(weekHyd.reduce((s, x) => s + x, 0) / weekHyd.length) : 0;

    const proteinAdherence =
      daysLogged > 0 && goals.protein_g > 0
        ? Math.min(100, Math.round((avgProtein / goals.protein_g) * 100))
        : 0;

    const weekWeights = allWeightPoints.filter(
      (p) => p.date_key >= weekStart && p.date_key <= weekEnd
    );
    const avgWeight =
      weekWeights.length > 0
        ? roundTo(
            weekWeights.reduce((s, p) => s + p.weight_kg, 0) / weekWeights.length,
            2
          )
        : null;

    let trendDelta: number | null = null;
    if (weekWeights.length >= 2 && diffDateKeysDays(weekWeights[weekWeights.length - 1].date_key, weekWeights[0].date_key) >= 1) {
      trendDelta = roundTo(
        weekWeights[weekWeights.length - 1].trend_kg - weekWeights[0].trend_kg,
        2
      );
    } else if (weekWeights.length === 1) {
      const prevWeights = allWeightPoints.filter((p) => p.date_key < weekStart);
      if (prevWeights.length > 0) {
        trendDelta = roundTo(
          weekWeights[0].trend_kg - prevWeights[prevWeights.length - 1].trend_kg,
          2
        );
      }
    }

    buckets.push({
      week_start: weekStart,
      label,
      days_logged: daysLogged,
      avg_calories: avgCalories,
      avg_burned_calories: avgBurnedCalories,
      avg_protein_g: avgProtein,
      avg_carbs_g: avgCarbs,
      avg_fat_g: avgFat,
      avg_water_ml: avgWater,
      total_intake_calories: totalIntakeCalories,
      total_burned_calories: totalBurnedCalories,
      total_deficit_calories: totalDeficitCalories,
      estimated_weight_change_kg: estimatedWeightChangeKg,
      calorie_estimate_source: movementEstimate.source,
      avg_weight_kg: avgWeight,
      trend_delta_kg: trendDelta,
      protein_adherence_pct: proteinAdherence,
    });
  }

  return buckets;
}

function shiftMonthKey(year: number, month0: number, deltaMonths: number): string {
  const dt = new Date(year, month0 + deltaMonths, 1, 12, 0, 0, 0);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getNutritionMonthlyCorrelation(
  profileId?: string,
  months = 12
): MonthlyCorrelationBucket[] {
  const db = getDb();
  const pid = resolveProfile(db, profileId);
  const goals = getProfileNutritionGoals(db, pid);
  const monthCount = Math.max(1, Math.min(24, Math.round(months)));

  const todayKey = getLocalDateKey();
  const cy = Number(todayKey.slice(0, 4));
  const cm = Number(todayKey.slice(5, 7)) - 1;
  const currentMonth = shiftMonthKey(cy, cm, 0);
  const minWindowMonth = shiftMonthKey(cy, cm, -(monthCount - 1));
  const minDateKey = `${minWindowMonth}-01`;

  const logRows = db
    .prepare(
      `SELECT date_key,
              SUM(calories) AS kcal,
              SUM(protein_g) AS pro,
              SUM(carbs_g) AS carb,
              SUM(fat_g) AS fat
       FROM nutrition_logs
       WHERE profile_id = ? AND date_key >= ?
       GROUP BY date_key`
    )
    .all(pid, minDateKey);

  const hydRows = db
    .prepare(
      `SELECT date_key, SUM(amount_ml) AS ml
       FROM hydration_logs
       WHERE profile_id = ? AND date_key >= ?
       GROUP BY date_key`
    )
    .all(pid, minDateKey);

  const weightSummary = listBodyMeasurements(pid);
  const allWeightPoints = weightSummary.points;

  const dayMap = new Map<string, { kcal: number; pro: number; carb: number; fat: number }>();
  for (const r of logRows) {
    const kcal = Number(r.kcal ?? 0);
    if (kcal <= 0) continue;
    dayMap.set(String(r.date_key), {
      kcal,
      pro: Number(r.pro ?? 0),
      carb: Number(r.carb ?? 0),
      fat: Number(r.fat ?? 0),
    });
  }

  const hydMap = new Map<string, number>();
  for (const r of hydRows) {
    const ml = Number(r.ml ?? 0);
    if (ml <= 0) continue;
    hydMap.set(String(r.date_key), ml);
  }

  let earliestMonth: string | null = null;
  for (const dk of dayMap.keys()) {
    const mk = dk.slice(0, 7);
    if (mk >= minWindowMonth && mk <= currentMonth && (!earliestMonth || mk < earliestMonth)) {
      earliestMonth = mk;
    }
  }
  for (const dk of hydMap.keys()) {
    const mk = dk.slice(0, 7);
    if (mk >= minWindowMonth && mk <= currentMonth && (!earliestMonth || mk < earliestMonth)) {
      earliestMonth = mk;
    }
  }
  for (const p of allWeightPoints) {
    const mk = p.date_key.slice(0, 7);
    if (mk >= minWindowMonth && mk <= currentMonth && (!earliestMonth || mk < earliestMonth)) {
      earliestMonth = mk;
    }
  }

  const monthKeys: string[] = [];
  if (!earliestMonth) {
    monthKeys.push(currentMonth);
  } else {
    for (let i = monthCount - 1; i >= 0; i--) {
      const mk = shiftMonthKey(cy, cm, -i);
      if (mk >= earliestMonth && mk <= currentMonth) {
        monthKeys.push(mk);
      }
    }
  }

  return monthKeys.map((monthKey) => {
    const monthDays: Array<{ kcal: number; pro: number; carb: number; fat: number }> = [];
    for (const [dk, entry] of dayMap.entries()) {
      if (dk.startsWith(monthKey)) {
        monthDays.push(entry);
      }
    }

    const monthHyd: number[] = [];
    for (const [dk, ml] of hydMap.entries()) {
      if (dk.startsWith(monthKey)) {
        monthHyd.push(ml);
      }
    }

    const daysLogged = monthDays.length;
    const avgCalories =
      daysLogged > 0
        ? Math.round(monthDays.reduce((s, x) => s + x.kcal, 0) / daysLogged)
        : 0;
    const avgProtein =
      daysLogged > 0
        ? roundTo(monthDays.reduce((s, x) => s + x.pro, 0) / daysLogged, 1)
        : 0;
    const avgCarbs =
      daysLogged > 0
        ? roundTo(monthDays.reduce((s, x) => s + x.carb, 0) / daysLogged, 1)
        : 0;
    const avgFat =
      daysLogged > 0
        ? roundTo(monthDays.reduce((s, x) => s + x.fat, 0) / daysLogged, 1)
        : 0;
    const avgWater =
      monthHyd.length > 0
        ? Math.round(monthHyd.reduce((s, x) => s + x, 0) / monthHyd.length)
        : 0;
    const proteinAdherence =
      daysLogged > 0 && goals.protein_g > 0
        ? Math.min(100, Math.round((avgProtein / goals.protein_g) * 100))
        : 0;

    const monthWeights = allWeightPoints.filter((p) => p.date_key.startsWith(monthKey));
    const weighInCount = monthWeights.length;
    const avgWeight =
      weighInCount > 0
        ? roundTo(
            monthWeights.reduce((s, p) => s + p.weight_kg, 0) / weighInCount,
            2
          )
        : null;

    let startWeight: number | null = null;
    let endWeight: number | null = null;
    let weightDelta: number | null = null;
    let trendDelta: number | null = null;

    if (weighInCount > 0) {
      const monthStartKey = `${monthKey}-01`;
      let prevPoint = null;
      for (const p of allWeightPoints) {
        if (p.date_key < monthStartKey) {
          prevPoint = p;
        } else {
          break;
        }
      }
      const endPoint = monthWeights[monthWeights.length - 1];
      const baselinePoint = prevPoint ?? (monthWeights.length >= 2 ? monthWeights[0] : null);

      startWeight = baselinePoint ? baselinePoint.weight_kg : monthWeights[0].weight_kg;
      endWeight = endPoint.weight_kg;
      if (baselinePoint) {
        weightDelta = roundTo(endPoint.weight_kg - baselinePoint.weight_kg, 2);
        trendDelta = roundTo(endPoint.trend_kg - baselinePoint.trend_kg, 2);
      }
    }

    return {
      month_key: monthKey,
      label: formatMonthYear(monthKey),
      days_logged: daysLogged,
      avg_calories: avgCalories,
      avg_protein_g: avgProtein,
      avg_carbs_g: avgCarbs,
      avg_fat_g: avgFat,
      avg_water_ml: avgWater,
      protein_adherence_pct: proteinAdherence,
      weigh_in_count: weighInCount,
      start_weight_kg: startWeight,
      end_weight_kg: endWeight,
      avg_weight_kg: avgWeight,
      weight_delta_kg: weightDelta,
      trend_delta_kg: trendDelta,
    };
  });
}

// ---------------- Backup Helpers ----------------

export function exportNutritionBackupData(profileIds: string[]): {
  foods: FoodItem[];
  recipeItems: RecipeIngredientItem[];
  bodyMeasurementsByProfile: Record<string, BodyMeasurement[]>;
  nutritionLogsByProfile: Record<string, NutritionLogEntry[]>;
  hydrationLogsByProfile: Record<string, HydrationLogEntry[]>;
  calorieBurnLogsByProfile: Record<string, CalorieBurnLogEntry[]>;
} {
  const db = getDb();
  ensureSeedFoods(db);

  // Export non-seed foods + any archived seed foods so overrides survive backup
  const foodRows = db
    .prepare("SELECT * FROM foods WHERE source != 'seed' OR is_archived = 1 ORDER BY created_at ASC")
    .all();
  const foods = foodRows.map(mapFoodRow);

  const recipeItemRows = db.prepare('SELECT * FROM recipe_items ORDER BY recipe_food_id ASC, sort_order ASC').all();
  const recipeItems: RecipeIngredientItem[] = recipeItemRows.map((r) => ({
    id: Number(r.id),
    recipe_food_id: String(r.recipe_food_id),
    ingredient_food_id: r.ingredient_food_id ? String(r.ingredient_food_id) : null,
    ingredient_name: String(r.ingredient_name),
    serving_label: String(r.serving_label),
    serving_qty: Number(r.serving_qty),
    grams: Number(r.grams),
    calories: Number(r.calories),
    protein_g: Number(r.protein_g),
    carbs_g: Number(r.carbs_g),
    fat_g: Number(r.fat_g),
    fiber_g: Number(r.fiber_g),
    sort_order: Number(r.sort_order ?? 0),
  }));

  const bodyMeasurementsByProfile: Record<string, BodyMeasurement[]> = {};
  const nutritionLogsByProfile: Record<string, NutritionLogEntry[]> = {};
  const hydrationLogsByProfile: Record<string, HydrationLogEntry[]> = {};
  const calorieBurnLogsByProfile: Record<string, CalorieBurnLogEntry[]> = {};

  for (const pid of profileIds) {
    bodyMeasurementsByProfile[pid] = db
      .prepare('SELECT * FROM body_measurements WHERE profile_id = ? ORDER BY date_key ASC')
      .all(pid)
      .map(mapMeasurementRow);

    nutritionLogsByProfile[pid] = db
      .prepare('SELECT * FROM nutrition_logs WHERE profile_id = ? ORDER BY date_key ASC, id ASC')
      .all(pid)
      .map(mapNutritionLogRow);

    hydrationLogsByProfile[pid] = db
      .prepare('SELECT * FROM hydration_logs WHERE profile_id = ? ORDER BY date_key ASC, id ASC')
      .all(pid)
      .map((r) => ({
        id: Number(r.id),
        profile_id: String(r.profile_id),
        date_key: String(r.date_key),
        amount_ml: Number(r.amount_ml),
        logged_at: String(r.logged_at),
      }));

    calorieBurnLogsByProfile[pid] = db
      .prepare('SELECT * FROM calorie_burn_logs WHERE profile_id = ? ORDER BY date_key ASC, id ASC')
      .all(pid)
      .map(mapCalorieBurnRow);
  }

  return {
    foods,
    recipeItems,
    bodyMeasurementsByProfile,
    nutritionLogsByProfile,
    hydrationLogsByProfile,
    calorieBurnLogsByProfile,
  };
}

export function importNutritionBackupDataInTx(
  db: SqliteDatabase,
  payload: {
    foods?: unknown[];
    recipeItems?: unknown[];
    bodyMeasurementsByProfile?: Record<string, unknown[]>;
    nutritionLogsByProfile?: Record<string, unknown[]>;
    hydrationLogsByProfile?: Record<string, unknown[]>;
    calorieBurnLogsByProfile?: Record<string, unknown[]>;
  }
): {
  foods: number;
  measurements: number;
  nutritionLogs: number;
  hydrationLogs: number;
  calorieBurnLogs: number;
} {
  ensureSeedFoods(db);
  const now = new Date().toISOString();
  const counts = { foods: 0, measurements: 0, nutritionLogs: 0, hydrationLogs: 0, calorieBurnLogs: 0 };

  if (Array.isArray(payload.foods)) {
    const upsertFood = db.prepare(
      `INSERT INTO foods
        (id, name, brand, barcode, category, source, base_unit, calories_per_100, protein_per_100, carbs_per_100, fat_per_100, fiber_per_100, servings, is_archived, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         brand = excluded.brand,
         barcode = excluded.barcode,
         category = excluded.category,
         source = excluded.source,
         base_unit = excluded.base_unit,
         calories_per_100 = excluded.calories_per_100,
         protein_per_100 = excluded.protein_per_100,
         carbs_per_100 = excluded.carbs_per_100,
         fat_per_100 = excluded.fat_per_100,
         fiber_per_100 = excluded.fiber_per_100,
         servings = excluded.servings,
         is_archived = excluded.is_archived,
         updated_at = excluded.updated_at`
    );

    for (const raw of payload.foods) {
      if (!raw || typeof raw !== 'object') continue;
      const f = raw as Record<string, unknown>;
      const id = typeof f.id === 'string' ? f.id.trim() : '';
      const name = typeof f.name === 'string' ? f.name.trim() : '';
      if (!id || !name) continue;
      upsertFood.run(
        id,
        name,
        typeof f.brand === 'string' ? f.brand : null,
        typeof f.barcode === 'string' ? f.barcode : null,
        typeof f.category === 'string' ? f.category : 'other',
        typeof f.source === 'string' ? f.source : 'custom',
        f.base_unit === 'ml' ? 'ml' : 'g',
        Number(f.calories_per_100) || 0,
        Number(f.protein_per_100) || 0,
        Number(f.carbs_per_100) || 0,
        Number(f.fat_per_100) || 0,
        Number(f.fiber_per_100) || 0,
        JSON.stringify(normalizeServings(f.servings)),
        f.is_archived ? 1 : 0,
        typeof f.created_at === 'string' && f.created_at ? f.created_at : now,
        typeof f.updated_at === 'string' && f.updated_at ? f.updated_at : now
      );
      counts.foods++;
    }
  }

  if (Array.isArray(payload.recipeItems)) {
    const itemsByRecipe = new Map<string, Array<Record<string, unknown>>>();
    for (const raw of payload.recipeItems) {
      if (!raw || typeof raw !== 'object') continue;
      const it = raw as Record<string, unknown>;
      const rid = typeof it.recipe_food_id === 'string' ? it.recipe_food_id.trim() : '';
      if (!rid) continue;
      if (!itemsByRecipe.has(rid)) itemsByRecipe.set(rid, []);
      itemsByRecipe.get(rid)!.push(it);
    }

    const delRecipe = db.prepare('DELETE FROM recipe_items WHERE recipe_food_id = ?');
    const insRecipe = db.prepare(
      `INSERT INTO recipe_items
        (recipe_food_id, ingredient_food_id, ingredient_name, serving_label, serving_qty, grams, calories, protein_g, carbs_g, fat_g, fiber_g, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const checkFood = db.prepare('SELECT 1 FROM foods WHERE id = ?');

    for (const [rid, items] of itemsByRecipe.entries()) {
      if (!checkFood.get(rid)) continue;
      delRecipe.run(rid);
      items.forEach((it, idx) => {
        const ingId =
          typeof it.ingredient_food_id === 'string' && checkFood.get(it.ingredient_food_id)
            ? it.ingredient_food_id
            : null;
        insRecipe.run(
          rid,
          ingId,
          typeof it.ingredient_name === 'string' ? it.ingredient_name : t('Malzeme'),
          typeof it.serving_label === 'string' ? it.serving_label : '100 g',
          Number(it.serving_qty) || 1,
          Number(it.grams) || 100,
          Number(it.calories) || 0,
          Number(it.protein_g) || 0,
          Number(it.carbs_g) || 0,
          Number(it.fat_g) || 0,
          Number(it.fiber_g) || 0,
          Number.isFinite(Number(it.sort_order)) ? Number(it.sort_order) : idx
        );
      });
    }
  }

  if (payload.bodyMeasurementsByProfile && typeof payload.bodyMeasurementsByProfile === 'object') {
    const upsertMeas = db.prepare(
      `INSERT INTO body_measurements (profile_id, date_key, weight_kg, body_fat_pct, waist_cm, notes, measured_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(profile_id, date_key) DO UPDATE SET
         weight_kg = excluded.weight_kg,
         body_fat_pct = excluded.body_fat_pct,
         waist_cm = excluded.waist_cm,
         notes = excluded.notes,
         measured_at = excluded.measured_at`
    );
    const checkProfile = db.prepare('SELECT 1 FROM profiles WHERE id = ?');

    for (const [fallbackPid, list] of Object.entries(payload.bodyMeasurementsByProfile)) {
      if (!Array.isArray(list)) continue;
      for (const raw of list) {
        if (!raw || typeof raw !== 'object') continue;
        const m = raw as Record<string, unknown>;
        const pid = typeof m.profile_id === 'string' && m.profile_id.trim() ? m.profile_id.trim() : fallbackPid;
        const dateKey = typeof m.date_key === 'string' ? m.date_key.trim() : '';
        const weight = Number(m.weight_kg);
        if (!pid || !checkProfile.get(pid) || !dateKey || !Number.isFinite(weight)) continue;
        upsertMeas.run(
          pid,
          dateKey,
          weight,
          m.body_fat_pct !== null && m.body_fat_pct !== undefined ? Number(m.body_fat_pct) : null,
          m.waist_cm !== null && m.waist_cm !== undefined ? Number(m.waist_cm) : null,
          typeof m.notes === 'string' ? m.notes : null,
          typeof m.measured_at === 'string' && m.measured_at ? m.measured_at : now,
          typeof m.created_at === 'string' && m.created_at ? m.created_at : now
        );
        counts.measurements++;
      }
    }
  }

  if (payload.nutritionLogsByProfile && typeof payload.nutritionLogsByProfile === 'object') {
    const checkProfile = db.prepare('SELECT 1 FROM profiles WHERE id = ?');
    const checkFood = db.prepare('SELECT 1 FROM foods WHERE id = ?');
    const delProfileDates = db.prepare('DELETE FROM nutrition_logs WHERE profile_id = ? AND date_key = ?');
    const insLog = db.prepare(
      `INSERT INTO nutrition_logs
        (profile_id, date_key, meal_type, food_id, food_name, brand, serving_label, serving_qty, grams, calories, protein_g, carbs_g, fat_g, fiber_g, notes, logged_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const clearedKeys = new Set<string>();
    for (const [fallbackPid, list] of Object.entries(payload.nutritionLogsByProfile)) {
      if (!Array.isArray(list)) continue;
      for (const raw of list) {
        if (!raw || typeof raw !== 'object') continue;
        const l = raw as Record<string, unknown>;
        const pid = typeof l.profile_id === 'string' && l.profile_id.trim() ? l.profile_id.trim() : fallbackPid;
        const dateKey = typeof l.date_key === 'string' ? l.date_key.trim() : '';
        if (!pid || !checkProfile.get(pid) || !dateKey) continue;
        const ck = `${pid}|${dateKey}`;
        if (!clearedKeys.has(ck)) {
          delProfileDates.run(pid, dateKey);
          clearedKeys.add(ck);
        }
        const fid = typeof l.food_id === 'string' && checkFood.get(l.food_id) ? l.food_id : null;
        insLog.run(
          pid,
          dateKey,
          typeof l.meal_type === 'string' ? l.meal_type : 'breakfast',
          fid,
          typeof l.food_name === 'string' ? l.food_name : t('Besin'),
          typeof l.brand === 'string' ? l.brand : null,
          typeof l.serving_label === 'string' ? l.serving_label : '100 g',
          Number(l.serving_qty) || 1,
          Number(l.grams) || 100,
          Number(l.calories) || 0,
          Number(l.protein_g) || 0,
          Number(l.carbs_g) || 0,
          Number(l.fat_g) || 0,
          Number(l.fiber_g) || 0,
          typeof l.notes === 'string' ? l.notes : null,
          typeof l.logged_at === 'string' && l.logged_at ? l.logged_at : now
        );
        counts.nutritionLogs++;
      }
    }
  }

  if (payload.hydrationLogsByProfile && typeof payload.hydrationLogsByProfile === 'object') {
    const checkProfile = db.prepare('SELECT 1 FROM profiles WHERE id = ?');
    const delHydDates = db.prepare('DELETE FROM hydration_logs WHERE profile_id = ? AND date_key = ?');
    const insHyd = db.prepare(
      'INSERT INTO hydration_logs (profile_id, date_key, amount_ml, logged_at) VALUES (?, ?, ?, ?)'
    );

    const clearedKeys = new Set<string>();
    for (const [fallbackPid, list] of Object.entries(payload.hydrationLogsByProfile)) {
      if (!Array.isArray(list)) continue;
      for (const raw of list) {
        if (!raw || typeof raw !== 'object') continue;
        const h = raw as Record<string, unknown>;
        const pid = typeof h.profile_id === 'string' && h.profile_id.trim() ? h.profile_id.trim() : fallbackPid;
        const dateKey = typeof h.date_key === 'string' ? h.date_key.trim() : '';
        const amount = Math.round(Number(h.amount_ml));
        if (!pid || !checkProfile.get(pid) || !dateKey || !Number.isFinite(amount) || amount <= 0) continue;
        const ck = `${pid}|${dateKey}`;
        if (!clearedKeys.has(ck)) {
          delHydDates.run(pid, dateKey);
          clearedKeys.add(ck);
        }
        insHyd.run(pid, dateKey, amount, typeof h.logged_at === 'string' && h.logged_at ? h.logged_at : now);
        counts.hydrationLogs++;
      }
    }
  }

  if (payload.calorieBurnLogsByProfile && typeof payload.calorieBurnLogsByProfile === 'object') {
    const checkProfile = db.prepare('SELECT 1 FROM profiles WHERE id = ?');
    const delBurnDates = db.prepare('DELETE FROM calorie_burn_logs WHERE profile_id = ? AND date_key = ?');
    const insBurn = db.prepare(
      'INSERT INTO calorie_burn_logs (profile_id, date_key, title, calories, duration_minutes, notes, logged_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );

    const clearedKeys = new Set<string>();
    for (const [fallbackPid, list] of Object.entries(payload.calorieBurnLogsByProfile)) {
      if (!Array.isArray(list)) continue;
      for (const raw of list) {
        if (!raw || typeof raw !== 'object') continue;
        const b = raw as Record<string, unknown>;
        const pid = typeof b.profile_id === 'string' && b.profile_id.trim() ? b.profile_id.trim() : fallbackPid;
        const dateKey = typeof b.date_key === 'string' ? b.date_key.trim() : '';
        const title = typeof b.title === 'string' ? b.title.trim() : '';
        const calories = Math.round(Number(b.calories));
        if (!pid || !checkProfile.get(pid) || !dateKey || !title || !Number.isFinite(calories) || calories <= 0) continue;
        const ck = `${pid}|${dateKey}`;
        if (!clearedKeys.has(ck)) {
          delBurnDates.run(pid, dateKey);
          clearedKeys.add(ck);
        }
        const dur =
          b.duration_minutes !== null && b.duration_minutes !== undefined && Number.isFinite(Number(b.duration_minutes))
            ? Math.round(Number(b.duration_minutes))
            : null;
        insBurn.run(
          pid,
          dateKey,
          title.slice(0, 120),
          calories,
          dur !== null && dur > 0 ? dur : null,
          typeof b.notes === 'string' ? b.notes : null,
          typeof b.logged_at === 'string' && b.logged_at ? b.logged_at : now
        );
        counts.calorieBurnLogs++;
      }
    }
  }

  return counts;
}
