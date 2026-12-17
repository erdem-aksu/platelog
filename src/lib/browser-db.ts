import {
  createCleanBrowserState,
  createDemoBrowserState,
  type BrowserDbState,
  type BrowserRoutineVersion,
} from './demo-seed';
import {
  aggregateRecipeMacros,
  calculateBmr,
  calculateCalibratedMovementCalories,
  calculateDailyMovementCalories,
  calculateFoodMacros,
  computeWeightTrend,
  DEFAULT_NUTRITION_GOALS,
  diffDateKeysDays,
  formatMonthYear,
  formatShortDate,
  getLocalDateKey,
  normalizeNutritionGoals,
  normalizeServings,
  parseLocalDateKey,
  shiftDateKey,
} from './nutrition';
import {
  COMMERCIAL_BAR_INVENTORY,
  COMMERCIAL_PLATE_INVENTORY,
  COMMERCIAL_STATION_PRESETS,
  DEFAULT_BAR_INVENTORY,
  DEFAULT_PLATE_INVENTORY,
  DEFAULT_STATION_PRESETS,
  inferBarId,
  normalizeBarInventory,
  normalizePlateInventory,
  normalizeStationPresets,
  recommendNextWeight,
} from './plates';
import { safeUuid } from './labels';
import {
  lookupExternalBarcode,
  searchExternalFoods,
  UpstreamSearchError,
} from './openfoodfacts';
import type {
  AuditItem,
  BodyMeasurement,
  CalendarWorkoutItem,
  CalorieBurnLogEntry,
  DailyEnergyBalance,
  DailyNutritionResponse,
  DailyNutritionTotals,
  DailyWorkoutBadge,
  ExercisePR,
  ExerciseSessionPoint,
  ExerciseStats,
  ExerciseTemplate,
  ExternalFoodCandidate,
  FoodCategory,
  FoodItem,
  FoodServing,
  Gym,
  HeatmapWorkoutExerciseItem,
  HydrationLogEntry,
  MealType,
  MonthlyCorrelationBucket,
  NutritionGoals,
  NutritionLogEntry,
  Profile,
  ProfileStatsResponse,
  RecipeFoodItem,
  RecipeIngredientItem,
  Routine,
  RoutineExercise,
  RoutineSet,
  SetType,
  ThemeMode,
  WeeklyCorrelationBucket,
  WeeklyStatBucket,
  WeightSummary,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from './types';
import { msg, t, localeTag, foldSearch } from './i18n';
import {
  assertValid,
  createRoutineSchema,
  createWorkoutSchema,
  updateRoutineSchema,
  updateWorkoutSchema,
  ValidationError,
} from './validation';
import { normalizeWeekdays, weekdaysFromTitle } from './routine-day';

const IDB_NAME = 'platelog_local_db';
const IDB_STORE = 'kv';
const IDB_KEY = 'state_v1';

let memoryState: BrowserDbState | null = null;
let loadPromise: Promise<BrowserDbState> | null = null;

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error(t('IndexedDB açılamadı.')));
  });
}

async function idbGetState(): Promise<BrowserDbState | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const db = await openIdb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => resolve((req.result as BrowserDbState | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function idbPutState(state: BrowserDbState): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const req = store.put(state, IDB_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('[PlateLog BrowserDB] IndexedDB kayıt hatası:', err);
  }
}

function withWeekdays(routine: Routine): Routine {
  return {
    ...routine,
    weekdays: Array.isArray(routine.weekdays)
      ? normalizeWeekdays(routine.weekdays)
      : weekdaysFromTitle(String(routine.title)),
  };
}

async function getState(): Promise<BrowserDbState> {
  if (memoryState) return memoryState;
  if (!loadPromise) {
    loadPromise = (async () => {
      const stored = await idbGetState();
      if (stored && Array.isArray(stored.profiles) && stored.profiles.length > 0) {
        stored.profiles = stored.profiles.map((profile) => ({
          ...profile,
          nutrition_goals: normalizeNutritionGoals(profile.nutrition_goals),
        }));
        if (!Array.isArray(stored.calorieBurnLogs)) {
          stored.calorieBurnLogs = [];
        }
        if (!Array.isArray(stored.routineVersions)) {
          stored.routineVersions = [];
        }
        ensureBrowserGyms(stored);
        stored.routines = stored.routines.map(withWeekdays);
        memoryState = stored;
        return stored;
      }
      const initial = createDemoBrowserState();
      memoryState = initial;
      await idbPutState(initial);
      return initial;
    })();
  }
  return loadPromise;
}

async function persistState(state: BrowserDbState): Promise<void> {
  memoryState = state;
  await idbPutState(state);
}

function allocIntId(state: BrowserDbState): number {
  const id = state.nextIntId || 1;
  state.nextIntId = id + 1;
  return id;
}

const MAX_ROUTINE_VERSIONS = 30;

function routineVersionSnapshot(routine: Routine) {
  return {
    title: routine.title,
    notes: routine.notes,
    sort_order: routine.sort_order,
    exercises: routine.exercises.map((exercise) => ({
      exercise_template_id: exercise.exercise_template_id,
      ...(typeof exercise.title === 'string' ? { title: exercise.title } : {}),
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

function addRoutineVersion(state: BrowserDbState, routine: Routine): void {
  const snapshot = routineVersionSnapshot(routine);
  const versionNumber =
    state.routineVersions
      .filter((entry) => entry.routine_id === routine.id)
      .reduce((max, entry) => Math.max(max, entry.version_number), 0) + 1;
  const version: BrowserRoutineVersion = {
    id: allocIntId(state),
    routine_id: routine.id,
    version_number: versionNumber,
    title: routine.title,
    exercise_count: routine.exercises.length,
    snapshot_json: JSON.stringify(snapshot),
    created_at: new Date().toISOString(),
  };
  state.routineVersions.push(version);
  const versions = state.routineVersions
    .filter((entry) => entry.routine_id === routine.id)
    .sort((a, b) => b.version_number - a.version_number || b.id - a.id);
  const keepIds = new Set(versions.slice(0, MAX_ROUTINE_VERSIONS).map((entry) => entry.id));
  state.routineVersions = state.routineVersions.filter(
    (entry) => entry.routine_id !== routine.id || keepIds.has(entry.id)
  );
}

function parseRoutineVersionSnapshot(raw: unknown): ReturnType<typeof routineVersionSnapshot> | null {
  if (typeof raw !== 'string') return null;
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    if (
      typeof value.title !== 'string' ||
      (value.notes !== null && typeof value.notes !== 'string') ||
      !Number.isFinite(Number(value.sort_order)) ||
      !Array.isArray(value.exercises)
    ) {
      return null;
    }
    const exercises: Routine['exercises'] = [];
    for (const rawExercise of value.exercises) {
      if (!rawExercise || typeof rawExercise !== 'object') return null;
      const exercise = rawExercise as Record<string, unknown>;
      if (
        typeof exercise.exercise_template_id !== 'string' ||
        (exercise.notes !== null && typeof exercise.notes !== 'string') ||
        !Number.isFinite(Number(exercise.rest_seconds)) ||
        (exercise.superset_id !== null && !Number.isFinite(Number(exercise.superset_id))) ||
        !Array.isArray(exercise.sets)
      ) {
        return null;
      }
      const sets: Routine['exercises'][number]['sets'] = [];
      for (const rawSet of exercise.sets) {
        if (!rawSet || typeof rawSet !== 'object') return null;
        const set = rawSet as Record<string, unknown>;
        if (!['normal', 'warmup', 'dropset', 'failure'].includes(String(set.type))) return null;
        const numericKeys = [
          'weight_kg', 'reps', 'rep_range_start', 'rep_range_end',
          'duration_seconds', 'distance_meters', 'custom_metric',
        ];
        if (numericKeys.some((key) => set[key] !== null && !Number.isFinite(Number(set[key])))) {
          return null;
        }
        sets.push({
          type: String(set.type) as SetType,
          weight_kg: set.weight_kg === null ? null : Number(set.weight_kg),
          reps: set.reps === null ? null : Number(set.reps),
          rep_range_start: set.rep_range_start === null ? null : Number(set.rep_range_start),
          rep_range_end: set.rep_range_end === null ? null : Number(set.rep_range_end),
          duration_seconds: set.duration_seconds === null ? null : Number(set.duration_seconds),
          distance_meters: set.distance_meters === null ? null : Number(set.distance_meters),
          custom_metric: set.custom_metric === null ? null : Number(set.custom_metric),
        });
      }
      exercises.push({
        exercise_template_id: exercise.exercise_template_id,
        title: typeof exercise.title === 'string' ? exercise.title : undefined,
        notes: exercise.notes as string | null,
        rest_seconds: Number(exercise.rest_seconds),
        superset_id: exercise.superset_id === null ? null : Number(exercise.superset_id),
        sets,
      });
    }
    return {
      title: value.title,
      notes: value.notes as string | null,
      sort_order: Number(value.sort_order),
      exercises,
    };
  } catch {
    return null;
  }
}

function roundTo(val: number, decimals = 1): number {
  const f = 10 ** decimals;
  return Math.round(val * f) / f;
}

const KCAL_PER_KG = 7700;

function jsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...(extraHeaders || {}),
    },
  });
}

function resolveProfile(state: BrowserDbState, requestedId?: string | null): string {
  const trimmed = requestedId?.trim();
  if (trimmed && state.profiles.some((p) => p.id === trimmed)) {
    return trimmed;
  }
  return state.profiles[0]?.id || '';
}

function hydrateRoutine(state: BrowserDbState, r: Routine): Routine {
  const exMap = new Map(state.exercises.map((e) => [e.id, e]));
  return {
    ...r,
    exercises: r.exercises.map((re) => {
      const tpl = exMap.get(re.exercise_template_id);
      return {
        ...re,
        title: tpl?.title || re.title || t('Egzersiz'),
        type: tpl?.type || re.type || 'weight_reps',
        primary_muscle_group: tpl?.primary_muscle_group || re.primary_muscle_group || 'other',
        secondary_muscle_groups: tpl?.secondary_muscle_groups || re.secondary_muscle_groups || [],
        equipment: tpl?.equipment || re.equipment || 'other',
        thumbnail_url: tpl?.thumbnail_url ?? null,
        video_url: tpl?.video_url ?? null,
      };
    }),
  };
}

function sanitizeCaloriesBurned(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.min(10000, Math.round(n));
}

function hydrateWorkout(state: BrowserDbState, w: Workout): Workout {
  const exMap = new Map(state.exercises.map((e) => [e.id, e]));
  return {
    ...w,
    calories_burned: w.calories_burned !== undefined ? w.calories_burned : null,
    exercises: w.exercises.map((we) => {
      const tpl = exMap.get(we.exercise_template_id);
      return {
        ...we,
        type: tpl?.type || we.type || 'weight_reps',
        primary_muscle_group: tpl?.primary_muscle_group || we.primary_muscle_group || 'other',
        secondary_muscle_groups: tpl?.secondary_muscle_groups || we.secondary_muscle_groups || [],
        equipment: tpl?.equipment || we.equipment || 'other',
        thumbnail_url: tpl?.thumbnail_url ?? null,
        video_url: tpl?.video_url ?? null,
      };
    }),
  };
}

function getMondayStart(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function getMondayKey(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00`);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return getLocalDateKey(d);
}

function formatWeekShort(date: Date): string {
  try {
    return new Intl.DateTimeFormat(localeTag(), {
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return getLocalDateKey(date).slice(5);
  }
}

function computeExercisePRs(state: BrowserDbState, profileId: string, exerciseIds: string[]): Record<string, ExercisePR> {
  const result: Record<string, ExercisePR> = {};
  const uniqueIds = Array.from(new Set(exerciseIds.filter(Boolean)));
  const profileWorkouts = state.workouts.filter((w) => w.profile_id === profileId);

  for (const exId of uniqueIds) {
    let maxWeight = 0;
    let maxE1rm = 0;
    let maxVolume = 0;
    for (const w of profileWorkouts) {
      for (const we of w.exercises) {
        if (we.exercise_template_id !== exId) continue;
        for (const s of we.sets) {
          if (!s.completed || s.type === 'warmup') continue;
          const wt = s.weight_kg ?? 0;
          const reps = s.reps ?? 0;
          if (wt > maxWeight) maxWeight = wt;
          if (wt > 0 && reps > 0) {
            const e1rm = reps === 1 ? wt : Math.round(wt * (1 + reps / 30) * 10) / 10;
            const vol = Math.round(wt * reps * 10) / 10;
            if (e1rm > maxE1rm) maxE1rm = e1rm;
            if (vol > maxVolume) maxVolume = vol;
          }
        }
      }
    }
    result[exId] = { max_weight: maxWeight, max_e1rm: maxE1rm, max_volume: maxVolume };
  }
  return result;
}

function computeExerciseStats(state: BrowserDbState, exerciseTemplateId: string, profileId: string): ExerciseStats {
  const profileWorkouts = state.workouts
    .filter((w) => w.profile_id === profileId)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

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

  for (const w of profileWorkouts) {
    for (const we of w.exercises) {
      if (we.exercise_template_id !== exerciseTemplateId) continue;
      for (const s of we.sets) {
        if (!s.completed) continue;
        const wt = s.weight_kg ?? 0;
        const reps = s.reps ?? 0;
        const vol = wt > 0 && reps > 0 ? Math.round(wt * reps * 100) / 100 : 0;

        let session = sessionsMap.get(w.id);
        if (!session) {
          session = {
            workout_id: w.id,
            workout_title: w.title,
            start_time: w.start_time,
            max_weight: 0,
            max_e1rm: 0,
            session_volume: 0,
            total_reps: 0,
            set_count: 0,
          };
          sessionsMap.set(w.id, session);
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
        if (s.type !== 'warmup') {
          if (wt > session.max_weight) session.max_weight = wt;
          if (wt > maxWeight) {
            maxWeight = wt;
            maxWeightDate = w.start_time;
          }
          if (wt > 0 && reps > 0) {
            const e1rm = reps === 1 ? wt : Math.round(wt * (1 + reps / 30) * 10) / 10;
            if (e1rm > session.max_e1rm) session.max_e1rm = e1rm;
            if (e1rm > maxE1rm) {
              maxE1rm = e1rm;
              maxE1rmDate = w.start_time;
            }
            if (vol > bestSetVolume) {
              bestSetVolume = vol;
              const wFmt = Number.isInteger(wt) ? String(wt) : Number(wt.toFixed(2)).toString();
              bestSetLabel = `${wFmt} kg × ${reps}`;
            }
          }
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
  return {
    total_sessions: totalSessions,
    total_sets: totalSets,
    total_reps: totalReps,
    total_volume_kg: Math.round(totalVolume * 10) / 10,
    avg_session_volume_kg: totalSessions > 0 ? Math.round((totalVolume / totalSessions) * 10) / 10 : 0,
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

function computeProfileStats(state: BrowserDbState, profileId: string, weeks = 12): ProfileStatsResponse {
  const safeWeeks = Math.min(Math.max(4, Math.floor(weeks)), 52);
  const profileWorkouts = state.workouts
    .filter((w) => w.profile_id === profileId)
    .map((w) => hydrateWorkout(state, w))
    .sort((a, b) => b.start_time.localeCompare(a.start_time));

  const workoutMetrics = new Map<string, { reps: number; volume: number; sets: number }>();
  let totalVolumeKg = 0;
  let totalSets = 0;

  for (const w of profileWorkouts) {
    const cur = { reps: 0, volume: 0, sets: 0 };
    for (const we of w.exercises) {
      for (const s of we.sets) {
        if (!s.completed) continue;
        const reps = s.reps ?? 0;
        const wt = s.weight_kg ?? 0;
        const vol = reps > 0 && wt > 0 ? reps * wt : 0;
        totalSets++;
        totalVolumeKg += vol;
        cur.reps += reps > 0 ? reps : 0;
        cur.volume += vol;
        cur.sets++;
      }
    }
    workoutMetrics.set(w.id, cur);
  }

  const currentMonday = getMondayStart(new Date());
  const buckets = new Map<string, WeeklyStatBucket>();
  const orderedBuckets: WeeklyStatBucket[] = [];
  for (let i = safeWeeks - 1; i >= 0; i--) {
    const d = new Date(currentMonday);
    d.setDate(currentMonday.getDate() - i * 7);
    const key = getLocalDateKey(d);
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
    const key = getLocalDateKey(d);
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
  const nowMs = Date.now();
  const cutoff7d = nowMs - 7 * 86400000;
  const cutoff30d = nowMs - 30 * 86400000;
  const heatmap7d: HeatmapWorkoutExerciseItem[] = [];
  const heatmap30d: HeatmapWorkoutExerciseItem[] = [];
  let duration7dMinutes = 0;
  let duration30dMinutes = 0;

  for (const w of profileWorkouts) {
    const startDate = new Date(w.start_time);
    const endDate = new Date(w.end_time || w.start_time);
    const durationMinutes = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 60000));
    const dateKey = getLocalDateKey(startDate);
    const weekKey = getLocalDateKey(getMondayStart(startDate));
    activeWeekKeys.add(weekKey);

    calendarWorkouts.push({
      id: w.id,
      title: w.title,
      start_time: w.start_time,
      end_time: w.end_time,
      duration_minutes: durationMinutes,
      date_key: dateKey,
    });

    const m = workoutMetrics.get(w.id) ?? { reps: 0, volume: 0, sets: 0 };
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

    const t = startDate.getTime();
    if (t >= cutoff30d) {
      duration30dMinutes += durationMinutes;
      if (t >= cutoff7d) duration7dMinutes += durationMinutes;
      for (const we of w.exercises) {
        const item: HeatmapWorkoutExerciseItem = {
          primary_muscle_group: we.primary_muscle_group || 'other',
          secondary_muscle_groups: we.secondary_muscle_groups || [],
          sets: we.sets.map((s) => ({ duration_seconds: s.duration_seconds })),
        };
        heatmap30d.push(item);
        if (t >= cutoff7d) heatmap7d.push(item);
      }
    }
  }

  let weekStreak = 0;
  const checkWeek = new Date(currentMonday);
  if (!activeWeekKeys.has(getLocalDateKey(checkWeek))) {
    checkWeek.setDate(checkWeek.getDate() - 7);
  }
  while (activeWeekKeys.has(getLocalDateKey(checkWeek))) {
    weekStreak++;
    checkWeek.setDate(checkWeek.getDate() - 7);
  }

  const thisWeek = orderedBuckets[orderedBuckets.length - 1];
  return {
    total_workouts: profileWorkouts.length,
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

function computeAuditProgression(state: BrowserDbState, profileId: string): AuditItem[] {
  const profile = state.profiles.find((p) => p.id === profileId);
  const effective = profile ? effectiveProfile(state, profile) : undefined;
  const plateInventory = effective?.plate_inventory || DEFAULT_PLATE_INVENTORY;
  const barInventory = effective?.bar_inventory || DEFAULT_BAR_INVENTORY;
  const stationPresets = effective?.station_presets || DEFAULT_STATION_PRESETS;

  const routines = state.routines
    .filter((r) => r.profile_id === profileId)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((r) => hydrateRoutine(state, r));

  const workouts = state.workouts
    .filter((w) => w.profile_id === profileId)
    .sort((a, b) => b.start_time.localeCompare(a.start_time))
    .slice(0, 100)
    .map((w) => hydrateWorkout(state, w));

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

      const wSummary = we.sets.map((s) => `${s.weight_kg ?? '-'}kg × ${formatWorkoutSetReps(s)}`).join(', ');
      const lSummary = le.sets.map((s) => `${s.weight_kg ?? '-'}kg × ${formatRoutineSetReps(s)}`).join(', ');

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
        const lMaxTargetReps = lNormal.reduce((acc, s) => acc + (s.rep_range_end ?? s.reps ?? 0), 0);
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
  return items;
}

function getMeasurementsSummary(state: BrowserDbState, profileId: string, days?: number): WeightSummary {
  const profile = state.profiles.find((p) => p.id === profileId);
  const goals = profile?.nutrition_goals || DEFAULT_NUTRITION_GOALS;
  const list = state.measurements
    .filter((m) => m.profile_id === profileId)
    .sort((a, b) => a.date_key.localeCompare(b.date_key));
  const fullSummary = computeWeightTrend(list, goals.target_weight_kg);
  if (days && Number.isFinite(days) && days > 0 && fullSummary.points.length > 0) {
    const cutoff = shiftDateKey(getLocalDateKey(), -Math.round(days) + 1);
    return {
      ...fullSummary,
      points: fullSummary.points.filter((p) => p.date_key >= cutoff),
    };
  }
  return fullSummary;
}

function getBmrForDate(
  state: BrowserDbState,
  profileId: string,
  dateKey: string,
  goals: NutritionGoals
): { bmr: number; weight_kg_used: number; has_weight_measurement: boolean } {
  const profileMeasurements = state.measurements
    .filter((m) => m.profile_id === profileId)
    .sort((a, b) => a.date_key.localeCompare(b.date_key));
  const onOrBefore = profileMeasurements.filter((m) => m.date_key <= dateKey);
  const weightMeas =
    onOrBefore.length > 0 ? onOrBefore[onOrBefore.length - 1] : profileMeasurements[0] ?? null;
  const weightKgUsed = weightMeas ? weightMeas.weight_kg : 75;
  const age = Math.max(14, Math.min(95, new Date().getFullYear() - (goals.birth_year ?? 1995)));

  return {
    bmr: calculateBmr({
      weight_kg: weightKgUsed,
      height_cm: goals.height_cm ?? 178,
      age,
      sex: goals.sex,
    }),
    weight_kg_used: weightKgUsed,
    has_weight_measurement: Boolean(weightMeas),
  };
}

function getMovementCalorieEstimate(
  state: BrowserDbState,
  profileId: string,
  asOfDateKey: string,
  goals: NutritionGoals,
  bmr: number
): { calories: number; source: 'movement_level' | 'weight_trend' } {
  const windowStart = shiftDateKey(asOfDateKey, -27);
  const intakeRows = state.nutritionLogs
    .filter(
      (entry) =>
        entry.profile_id === profileId &&
        entry.date_key >= windowStart &&
        entry.date_key <= asOfDateKey
    )
    .map((entry) => ({ date_key: entry.date_key, calories: entry.calories }));
  const weightRows = state.measurements
    .filter(
      (measurement) =>
        measurement.profile_id === profileId &&
        measurement.date_key >= windowStart &&
        measurement.date_key <= asOfDateKey
    )
    .map((measurement) => ({
      date_key: measurement.date_key,
      weight_kg: measurement.weight_kg,
    }));
  const workoutCalories = state.workouts.reduce((sum, workout) => {
    if (
      workout.profile_id !== profileId ||
      workout.calories_burned === null ||
      workout.calories_burned === undefined
    ) {
      return sum;
    }
    const localDateKey = getLocalDateKey(new Date(workout.start_time));
    if (localDateKey < windowStart || localDateKey > asOfDateKey) return sum;
    return sum + Math.max(0, Number(workout.calories_burned));
  }, 0);
  const manualBurnCalories = state.calorieBurnLogs.reduce((sum, entry) => {
    if (
      entry.profile_id !== profileId ||
      entry.date_key < windowStart ||
      entry.date_key > asOfDateKey
    ) {
      return sum;
    }
    return sum + Math.max(0, entry.calories);
  }, 0);
  const calibratedCalories = calculateCalibratedMovementCalories({
    asOfDateKey,
    bmr,
    intakeRows,
    weightRows,
    exerciseCalories: workoutCalories + manualBurnCalories,
  });
  return calibratedCalories === null
    ? {
        calories: calculateDailyMovementCalories(bmr, goals.daily_movement_level),
        source: 'movement_level',
      }
    : { calories: calibratedCalories, source: 'weight_trend' };
}

function getDailyNutritionData(state: BrowserDbState, profileId: string, dateKey: string): DailyNutritionResponse {
  const profile = state.profiles.find((p) => p.id === profileId);
  const goals = profile?.nutrition_goals || { ...DEFAULT_NUTRITION_GOALS };
  const logs = state.nutritionLogs
    .filter((l) => l.profile_id === profileId && l.date_key === dateKey)
    .sort((a, b) => a.logged_at.localeCompare(b.logged_at) || a.id - b.id);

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
  for (const entry of logs) {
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

  const hydrationEntries = state.hydrationLogs
    .filter((h) => h.profile_id === profileId && h.date_key === dateKey)
    .sort((a, b) => b.logged_at.localeCompare(a.logged_at) || b.id - a.id);
  const hydrationMl = hydrationEntries.reduce((sum, h) => sum + h.amount_ml, 0);

  const workouts: DailyWorkoutBadge[] = [];
  for (const w of state.workouts) {
    if (w.profile_id !== profileId) continue;
    const startDt = new Date(w.start_time);
    if (getLocalDateKey(startDt) !== dateKey) continue;
    const endDt = new Date(w.end_time);
    const durationMin = Math.max(0, Math.round((endDt.getTime() - startDt.getTime()) / 60000));
    let vol = 0;
    for (const ex of w.exercises) {
      for (const s of ex.sets) {
        if (s.completed && s.weight_kg && s.reps) vol += s.weight_kg * s.reps;
      }
    }
    workouts.push({
      id: w.id,
      title: w.title,
      duration_minutes: durationMin,
      total_volume_kg: Math.round(vol),
      calories_burned:
        w.calories_burned !== null && w.calories_burned !== undefined
          ? Number(w.calories_burned)
          : null,
    });
  }

  const burnEntries = state.calorieBurnLogs
    .filter((b) => b.profile_id === profileId && b.date_key === dateKey)
    .sort((a, b) => b.logged_at.localeCompare(a.logged_at) || b.id - a.id);

  const bmrData = getBmrForDate(state, profileId, dateKey, goals);
  const bmr = bmrData.bmr;
  const movementEstimate = getMovementCalorieEstimate(
    state,
    profileId,
    shiftDateKey(dateKey, -1),
    goals,
    bmr
  );
  const workoutCalories = workouts.reduce(
    (sum, w) => sum + (w.calories_burned && w.calories_burned > 0 ? w.calories_burned : 0),
    0
  );
  const manualBurnCalories = burnEntries.reduce((sum, b) => sum + b.calories, 0);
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
    hydration_ml: hydrationMl,
    hydration_entries: hydrationEntries,
    hydration_recent: state.hydrationLogs.some(
      (h) => h.profile_id === profileId && h.date_key >= shiftDateKey(getLocalDateKey(), -30)
    ),
    workouts,
    burn_entries: burnEntries,
    energy_balance,
  };
}

function computeNutritionCorrelation(state: BrowserDbState, profileId: string, weeks = 4): WeeklyCorrelationBucket[] {
  const profile = state.profiles.find((p) => p.id === profileId);
  const goals = profile?.nutrition_goals || DEFAULT_NUTRITION_GOALS;
  const weekCount = Math.max(1, Math.min(12, Math.round(weeks)));
  const todayKey = getLocalDateKey();
  const currentMonday = getMondayKey(todayKey);
  const startMonday = shiftDateKey(currentMonday, -(weekCount - 1) * 7);

  const dayMap = new Map<string, { kcal: number; pro: number; carb: number; fat: number }>();
  for (const l of state.nutritionLogs) {
    if (l.profile_id !== profileId || l.date_key < startMonday) continue;
    const cur = dayMap.get(l.date_key) ?? { kcal: 0, pro: 0, carb: 0, fat: 0 };
    cur.kcal += l.calories;
    cur.pro += l.protein_g;
    cur.carb += l.carbs_g;
    cur.fat += l.fat_g;
    dayMap.set(l.date_key, cur);
  }

  const hydMap = new Map<string, number>();
  for (const h of state.hydrationLogs) {
    if (h.profile_id !== profileId || h.date_key < startMonday) continue;
    hydMap.set(h.date_key, (hydMap.get(h.date_key) ?? 0) + h.amount_ml);
  }

  const workoutBurnByDate = new Map<string, number>();
  for (const w of state.workouts) {
    if (w.profile_id !== profileId || w.calories_burned === null || w.calories_burned === undefined) {
      continue;
    }
    const localKey = getLocalDateKey(new Date(w.start_time));
    if (localKey < startMonday) continue;
    workoutBurnByDate.set(
      localKey,
      (workoutBurnByDate.get(localKey) ?? 0) + Math.round(Number(w.calories_burned))
    );
  }
  const manualBurnByDate = new Map<string, number>();
  for (const b of state.calorieBurnLogs) {
    if (b.profile_id !== profileId || b.date_key < startMonday) continue;
    manualBurnByDate.set(b.date_key, (manualBurnByDate.get(b.date_key) ?? 0) + b.calories);
  }

  const allWeightPoints = getMeasurementsSummary(state, profileId).points;
  const buckets: WeeklyCorrelationBucket[] = [];

  for (let w = 0; w < weekCount; w++) {
    const weekStart = shiftDateKey(startMonday, w * 7);
    const weekEnd = shiftDateKey(weekStart, 6);
    const label = `${formatShortDate(weekStart)} - ${formatShortDate(weekEnd)}`;
    const calibrationEndDate = shiftDateKey(weekStart, -1);
    const calibrationBmr = getBmrForDate(state, profileId, calibrationEndDate, goals).bmr;
    const movementEstimate = getMovementCalorieEstimate(
      state,
      profileId,
      calibrationEndDate,
      goals,
      calibrationBmr
    );
    const weekDays: Array<{ kcal: number; pro: number; carb: number; fat: number }> = [];
    const weekBurned: number[] = [];
    const weekHyd: number[] = [];

    for (let d = 0; d < 7; d++) {
      const k = shiftDateKey(weekStart, d);
      if (k > todayKey) break;
      const entry = dayMap.get(k);
      if (entry && entry.kcal > 0) {
        weekDays.push(entry);
        const bmrCalories = getBmrForDate(state, profileId, k, goals).bmr;
        weekBurned.push(
          bmrCalories +
            movementEstimate.calories +
            (workoutBurnByDate.get(k) ?? 0) +
            Math.round(manualBurnByDate.get(k) ?? 0)
        );
      }
      const h = hydMap.get(k);
      if (h && h > 0) weekHyd.push(h);
    }

    const daysLogged = weekDays.length;
    const avgCalories = daysLogged > 0 ? Math.round(weekDays.reduce((s, x) => s + x.kcal, 0) / daysLogged) : 0;
    const avgProtein = daysLogged > 0 ? roundTo(weekDays.reduce((s, x) => s + x.pro, 0) / daysLogged, 1) : 0;
    const avgCarbs = daysLogged > 0 ? roundTo(weekDays.reduce((s, x) => s + x.carb, 0) / daysLogged, 1) : 0;
    const avgFat = daysLogged > 0 ? roundTo(weekDays.reduce((s, x) => s + x.fat, 0) / daysLogged, 1) : 0;
    const avgWater = weekHyd.length > 0 ? Math.round(weekHyd.reduce((s, x) => s + x, 0) / weekHyd.length) : 0;
    const proteinAdherence =
      daysLogged > 0 && goals.protein_g > 0 ? Math.min(100, Math.round((avgProtein / goals.protein_g) * 100)) : 0;

    const weekWeights = allWeightPoints.filter((p) => p.date_key >= weekStart && p.date_key <= weekEnd);
    const avgWeight =
      weekWeights.length > 0
        ? roundTo(weekWeights.reduce((s, p) => s + p.weight_kg, 0) / weekWeights.length, 2)
        : null;

    let trendDelta: number | null = null;
    if (
      weekWeights.length >= 2 &&
      diffDateKeysDays(weekWeights[weekWeights.length - 1].date_key, weekWeights[0].date_key) >= 1
    ) {
      trendDelta = roundTo(weekWeights[weekWeights.length - 1].trend_kg - weekWeights[0].trend_kg, 2);
    } else if (weekWeights.length === 1) {
      const prevWeights = allWeightPoints.filter((p) => p.date_key < weekStart);
      if (prevWeights.length > 0) {
        trendDelta = roundTo(weekWeights[0].trend_kg - prevWeights[prevWeights.length - 1].trend_kg, 2);
      }
    }

    const hasLoggedDays = daysLogged > 0;
    const totalIntakeCalories = hasLoggedDays
      ? weekDays.reduce((s, x) => s + Math.round(x.kcal), 0)
      : null;
    const totalBurnedCalories = hasLoggedDays
      ? weekBurned.reduce((s, x) => s + x, 0)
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

function computeNutritionMonthlyCorrelation(
  state: BrowserDbState,
  profileId: string,
  months = 12
): MonthlyCorrelationBucket[] {
  const profile = state.profiles.find((p) => p.id === profileId);
  const goals = profile?.nutrition_goals || DEFAULT_NUTRITION_GOALS;
  const monthCount = Math.max(1, Math.min(24, Math.round(months)));

  const todayKey = getLocalDateKey();
  const cy = Number(todayKey.slice(0, 4));
  const cm = Number(todayKey.slice(5, 7)) - 1;
  const currentMonth = shiftMonthKey(cy, cm, 0);
  const minWindowMonth = shiftMonthKey(cy, cm, -(monthCount - 1));
  const minDateKey = `${minWindowMonth}-01`;

  const dayMap = new Map<string, { kcal: number; pro: number; carb: number; fat: number }>();
  for (const l of state.nutritionLogs) {
    if (l.profile_id !== profileId || l.date_key < minDateKey) continue;
    const cur = dayMap.get(l.date_key) ?? { kcal: 0, pro: 0, carb: 0, fat: 0 };
    cur.kcal += l.calories;
    cur.pro += l.protein_g;
    cur.carb += l.carbs_g;
    cur.fat += l.fat_g;
    dayMap.set(l.date_key, cur);
  }
  for (const [dk, entry] of dayMap.entries()) {
    if (entry.kcal <= 0) dayMap.delete(dk);
  }

  const hydMap = new Map<string, number>();
  for (const h of state.hydrationLogs) {
    if (h.profile_id !== profileId || h.date_key < minDateKey || h.amount_ml <= 0) continue;
    hydMap.set(h.date_key, (hydMap.get(h.date_key) ?? 0) + h.amount_ml);
  }

  const allWeightPoints = getMeasurementsSummary(state, profileId).points;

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

async function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(t('Görsel okunamadı.')));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (file.type.startsWith('video/')) {
        resolve(rawUrl);
        return;
      }
      if (typeof document === 'undefined' || typeof Image === 'undefined') {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxSide = 640;
        let w = img.width;
        let h = img.height;
        if (w > maxSide || h > maxSide) {
          if (w >= h) {
            h = Math.round((h * maxSide) / w);
            w = maxSide;
          } else {
            w = Math.round((w * maxSide) / h);
            h = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

// ---------------- Public Browser Mode Helpers ----------------

export async function getBrowserDbMeta(): Promise<{ isDemoData: boolean }> {
  const state = await getState();
  return { isDemoData: Boolean(state.isDemoData) };
}

export async function resetBrowserDbToClean(): Promise<void> {
  const next = createCleanBrowserState();
  await persistState(next);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem('platelog_profile_id', next.profiles[0].id);
      window.localStorage.removeItem(`platelog_draft_${next.profiles[0].id}`);
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent('platelog:browser-db-changed', { detail: { isDemoData: false } }));
  }
}

export async function resetBrowserDbToDemo(): Promise<void> {
  const next = createDemoBrowserState();
  await persistState(next);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem('platelog_profile_id', next.profiles[0].id);
      window.localStorage.removeItem(`platelog_draft_${next.profiles[0].id}`);
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent('platelog:browser-db-changed', { detail: { isDemoData: true } }));
  }
}

// ---------------- Main Browser API Router ----------------

async function parseJsonBody(init?: RequestInit): Promise<Record<string, unknown>> {
  if (!init?.body) return {};
  if (typeof init.body === 'string') {
    try {
      return (JSON.parse(init.body) as Record<string, unknown>) || {};
    } catch {
      return {};
    }
  }
  return {};
}

function defaultGymFromProfile(profile: Profile | undefined, nowIso: string): Gym {
  return {
    id: 'home',
    name: 'Ev Salonu',
    plate_inventory: (profile?.plate_inventory || DEFAULT_PLATE_INVENTORY).map((p) => ({ ...p })),
    bar_inventory: (profile?.bar_inventory || DEFAULT_BAR_INVENTORY).map((b) => ({ ...b })),
    station_presets: (profile?.station_presets || DEFAULT_STATION_PRESETS).map((s) => ({
      ...s,
      plates_per_side: [...s.plates_per_side],
    })),
    fixed_dumbbells: profile?.fixed_dumbbells ?? false,
    created_at: nowIso,
  };
}

function ensureBrowserGyms(state: BrowserDbState): Gym[] {
  if (!Array.isArray(state.gyms) || state.gyms.length === 0) {
    state.gyms = [defaultGymFromProfile(state.profiles[0], new Date().toISOString())];
  }
  const ids = new Set(state.gyms.map((g) => g.id));
  const fallbackId = state.gyms[0].id;
  for (const p of state.profiles) {
    if (!p.active_gym_id || !ids.has(p.active_gym_id)) {
      p.active_gym_id = fallbackId;
    }
  }
  return state.gyms;
}

function effectiveProfile(state: BrowserDbState, profile: Profile): Profile {
  const gym = state.gyms?.find((g) => g.id === profile.active_gym_id);
  if (!gym) return profile;
  return {
    ...profile,
    active_gym_id: gym.id,
    plate_inventory: gym.plate_inventory,
    bar_inventory: gym.bar_inventory,
    station_presets: gym.station_presets,
    fixed_dumbbells: gym.fixed_dumbbells,
  };
}

function mirrorGymOntoProfiles(state: BrowserDbState, gym: Gym): void {
  for (const p of state.profiles) {
    if (p.active_gym_id === gym.id) {
      p.plate_inventory = gym.plate_inventory;
      p.bar_inventory = gym.bar_inventory;
      p.station_presets = gym.station_presets;
      p.fixed_dumbbells = gym.fixed_dumbbells;
    }
  }
}

function cloneGymInventories(gym: Gym) {
  return {
    plate_inventory: gym.plate_inventory.map((p) => ({ ...p })),
    bar_inventory: gym.bar_inventory.map((b) => ({ ...b })),
    station_presets: gym.station_presets.map((s) => ({
      ...s,
      plates_per_side: [...s.plates_per_side],
    })),
  };
}

function createGymInState(
  state: BrowserDbState,
  input: {
    name: string;
    preset?: unknown;
    copy_from_gym_id?: unknown;
    plate_inventory?: unknown;
    bar_inventory?: unknown;
    station_presets?: unknown;
    fixed_dumbbells?: unknown;
  }
): { gym: Gym } | { error: string } {
  const name = input.name.trim();
  if (!name) return { error: t('Salon adı gerekli.') };
  const copyId = typeof input.copy_from_gym_id === 'string' ? input.copy_from_gym_id.trim() : '';
  const source = copyId ? state.gyms.find((g) => g.id === copyId) : undefined;
  if (copyId && !source) return { error: t('Kaynak salon bulunamadı: {id}', { id: copyId }) };

  const isCommercial = input.preset === 'commercial';
  const baseSlug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'salon';
  let id = `${baseSlug}-${Math.random().toString(16).slice(2, 6)}`;
  while (state.gyms.some((g) => g.id === id)) {
    id = `${baseSlug}-${Math.random().toString(16).slice(2, 8)}`;
  }

  const defaults = source
    ? cloneGymInventories(source)
    : isCommercial
      ? {
          plate_inventory: COMMERCIAL_PLATE_INVENTORY.map((p) => ({ ...p })),
          bar_inventory: COMMERCIAL_BAR_INVENTORY.map((b) => ({ ...b })),
          station_presets: COMMERCIAL_STATION_PRESETS.map((s) => ({
            ...s,
            plates_per_side: [...s.plates_per_side],
          })),
        }
      : {
          plate_inventory: DEFAULT_PLATE_INVENTORY.map((p) => ({ ...p })),
          bar_inventory: DEFAULT_BAR_INVENTORY.map((b) => ({ ...b })),
          station_presets: DEFAULT_STATION_PRESETS.map((s) => ({
            ...s,
            plates_per_side: [...s.plates_per_side],
          })),
        };

  const plateInventory = Array.isArray(input.plate_inventory)
    ? normalizePlateInventory(input.plate_inventory)
    : defaults.plate_inventory;
  const normalizedBars = Array.isArray(input.bar_inventory)
    ? normalizeBarInventory(input.bar_inventory)
    : [];
  const barInventory = normalizedBars.length > 0 ? normalizedBars : defaults.bar_inventory;
  const stationPresets = Array.isArray(input.station_presets)
    ? normalizeStationPresets(input.station_presets)
    : defaults.station_presets;
  const fixedDumbbells =
    typeof input.fixed_dumbbells === 'boolean'
      ? input.fixed_dumbbells
      : source
        ? source.fixed_dumbbells
        : isCommercial;

  const gym: Gym = {
    id,
    name,
    plate_inventory: plateInventory,
    bar_inventory: barInventory,
    station_presets: stationPresets,
    fixed_dumbbells: fixedDumbbells,
    created_at: new Date().toISOString(),
  };
  state.gyms.push(gym);
  return { gym };
}

function updateGymInState(
  state: BrowserDbState,
  id: string,
  input: {
    name?: unknown;
    plate_inventory?: unknown;
    bar_inventory?: unknown;
    station_presets?: unknown;
    fixed_dumbbells?: unknown;
  }
): Gym | null {
  const existing = state.gyms.find((g) => g.id === id);
  if (!existing) return null;
  if (typeof input.name === 'string' && input.name.trim()) {
    existing.name = input.name.trim();
  }
  if (Array.isArray(input.plate_inventory)) {
    existing.plate_inventory = normalizePlateInventory(input.plate_inventory);
  }
  if (Array.isArray(input.bar_inventory)) {
    const normalizedBars = normalizeBarInventory(input.bar_inventory);
    existing.bar_inventory =
      normalizedBars.length > 0 ? normalizedBars : DEFAULT_BAR_INVENTORY.map((b) => ({ ...b }));
  }
  if (Array.isArray(input.station_presets)) {
    existing.station_presets = normalizeStationPresets(input.station_presets);
  }
  if (typeof input.fixed_dumbbells === 'boolean') {
    existing.fixed_dumbbells = input.fixed_dumbbells;
  }
  return existing;
}

function deleteGymFromState(
  state: BrowserDbState,
  id: string
): { ok: true } | { error: string; status: number } {
  if (state.gyms.length <= 1) {
    return { error: t('En az bir salon/alan bulunmalıdır.'), status: 400 };
  }
  const idx = state.gyms.findIndex((g) => g.id === id);
  if (idx === -1) return { error: t('Salon bulunamadı.'), status: 404 };
  const fallback = [...state.gyms]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .find((g) => g.id !== id);
  state.gyms.splice(idx, 1);
  if (fallback) {
    for (const p of state.profiles) {
      if (p.active_gym_id === id) {
        p.active_gym_id = fallback.id;
        p.plate_inventory = fallback.plate_inventory;
        p.bar_inventory = fallback.bar_inventory;
        p.station_presets = fallback.station_presets;
        p.fixed_dumbbells = fallback.fixed_dumbbells;
      }
    }
  }
  return { ok: true };
}

export async function handleBrowserApi(input: string, init?: RequestInit): Promise<Response> {
  try {
    const method = (init?.method || 'GET').toUpperCase();
    const url = new URL(input, 'http://localhost');
    const pathname = url.pathname;
    const sp = url.searchParams;
    const state = await getState();
    ensureBrowserGyms(state);

    // ---- Gyms ----
    if (pathname === '/api/gyms') {
      if (method === 'GET') {
        const gyms = [...state.gyms].sort((a, b) => a.created_at.localeCompare(b.created_at));
        return jsonResponse({ gyms });
      }
      if (method === 'POST') {
        const body = await parseJsonBody(init);
        if (!body?.name || typeof body.name !== 'string' || !body.name.trim()) {
          return jsonResponse({ error: t('Salon adı gerekli.') }, 400);
        }
        const result = createGymInState(state, {
          name: body.name,
          preset: body.preset,
          copy_from_gym_id: body.copy_from_gym_id,
          plate_inventory: body.plate_inventory,
          bar_inventory: body.bar_inventory,
          station_presets: body.station_presets,
          fixed_dumbbells: body.fixed_dumbbells,
        });
        if ('error' in result) return jsonResponse({ error: result.error }, 400);
        const gym = result.gym;
        const profileIdRaw = body.profile_id;
        if (typeof profileIdRaw === 'string' && profileIdRaw.trim()) {
          const prof = state.profiles.find((p) => p.id === profileIdRaw.trim());
          if (prof) {
            prof.active_gym_id = gym.id;
            prof.plate_inventory = gym.plate_inventory;
            prof.bar_inventory = gym.bar_inventory;
            prof.station_presets = gym.station_presets;
            prof.fixed_dumbbells = gym.fixed_dumbbells;
          }
        }
        await persistState(state);
        return jsonResponse({ gym }, 201);
      }
    }

    const gymMatch = /^\/api\/gyms\/([^/]+)$/.exec(pathname);
    if (gymMatch) {
      const gymId = decodeURIComponent(gymMatch[1]);
      if (method === 'PATCH') {
        const body = await parseJsonBody(init);
        const gym = updateGymInState(state, gymId, {
          name: body?.name,
          plate_inventory: body?.plate_inventory,
          bar_inventory: body?.bar_inventory,
          station_presets: body?.station_presets,
          fixed_dumbbells: body?.fixed_dumbbells,
        });
        if (!gym) return jsonResponse({ error: t('Salon bulunamadı.') }, 404);
        mirrorGymOntoProfiles(state, gym);
        await persistState(state);
        return jsonResponse({ gym });
      }
      if (method === 'DELETE') {
        const result = deleteGymFromState(state, gymId);
        if ('error' in result) return jsonResponse({ error: result.error }, result.status);
        await persistState(state);
        return jsonResponse({ ok: true });
      }
    }

    // ---- Profiles ----
    if (pathname === '/api/profiles') {
      if (method === 'GET') {
        return jsonResponse({ profiles: state.profiles.map((p) => effectiveProfile(state, p)) });
      }
      if (method === 'POST') {
        const body = await parseJsonBody(init);
        const name = String(body.name || '').trim();
        if (!name) return jsonResponse({ error: t('Profil adı zorunludur.') }, 400);
        const slug =
          name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'profil';
        const id = `${slug}-${Math.random().toString(16).slice(2, 6)}`;
        const now = new Date().toISOString();
        const theme: ThemeMode = body.theme === 'dark' ? 'dark' : 'light';
        const profile: Profile = {
          id,
          name,
          avatar_color: typeof body.avatar_color === 'string' ? body.avatar_color : '#8b5cf6',
          theme,
          active_gym_id:
            typeof body.active_gym_id === 'string' &&
            state.gyms.some((g) => g.id === body.active_gym_id)
              ? body.active_gym_id
              : state.gyms[0]?.id ?? 'home',
          fixed_dumbbells: typeof body.fixed_dumbbells === 'boolean' ? body.fixed_dumbbells : false,
          plate_inventory: Array.isArray(body.plate_inventory)
            ? normalizePlateInventory(body.plate_inventory)
            : DEFAULT_PLATE_INVENTORY.map((p) => ({ ...p })),
          bar_inventory:
            Array.isArray(body.bar_inventory) && normalizeBarInventory(body.bar_inventory).length > 0
              ? normalizeBarInventory(body.bar_inventory)
              : DEFAULT_BAR_INVENTORY.map((b) => ({ ...b })),
          station_presets:
            body.station_presets !== undefined
              ? normalizeStationPresets(body.station_presets)
              : DEFAULT_STATION_PRESETS.map((s) => ({ ...s, plates_per_side: [...s.plates_per_side] })),
          nutrition_goals: body.nutrition_goals
            ? normalizeNutritionGoals(body.nutrition_goals)
            : { ...DEFAULT_NUTRITION_GOALS },
          created_at: now,
        };
        state.profiles.push(profile);
        await persistState(state);
        return jsonResponse({ profile: effectiveProfile(state, profile) }, 201);
      }
    }

    const profileMatch = /^\/api\/profiles\/([^/]+)$/.exec(pathname);
    if (profileMatch) {
      const id = decodeURIComponent(profileMatch[1]);
      const idx = state.profiles.findIndex((p) => p.id === id);
      if (method === 'PATCH') {
        if (idx === -1) return jsonResponse({ error: t('Profil bulunamadı.') }, 404);
        const body = await parseJsonBody(init);
        const existing = state.profiles[idx];
        let targetGym = existing.active_gym_id
          ? state.gyms.find((g) => g.id === existing.active_gym_id)
          : undefined;
        if (body.active_gym_id !== undefined) {
          const requestedId =
            typeof body.active_gym_id === 'string' ? body.active_gym_id.trim() : '';
          const requested = state.gyms.find((g) => g.id === requestedId);
          if (!requested) {
            return jsonResponse({ error: t('Salon bulunamadı: {id}', { id: requestedId }) }, 400);
          }
          targetGym = requested;
        }
        if (!targetGym) targetGym = state.gyms[0];
        if (
          targetGym &&
          (body.plate_inventory !== undefined ||
            body.bar_inventory !== undefined ||
            body.station_presets !== undefined ||
            body.fixed_dumbbells !== undefined)
        ) {
          updateGymInState(state, targetGym.id, {
            plate_inventory: body.plate_inventory,
            bar_inventory: body.bar_inventory,
            station_presets: body.station_presets,
            fixed_dumbbells: body.fixed_dumbbells,
          });
        }
        const updated: Profile = {
          ...existing,
          name: body.name !== undefined ? String(body.name).trim() || existing.name : existing.name,
          avatar_color: typeof body.avatar_color === 'string' ? body.avatar_color : existing.avatar_color,
          theme: body.theme === 'light' || body.theme === 'dark' ? body.theme : existing.theme,
          active_gym_id: targetGym?.id ?? existing.active_gym_id,
          plate_inventory: targetGym?.plate_inventory ?? existing.plate_inventory,
          bar_inventory: targetGym?.bar_inventory ?? existing.bar_inventory,
          station_presets: targetGym?.station_presets ?? existing.station_presets,
          fixed_dumbbells: targetGym?.fixed_dumbbells ?? existing.fixed_dumbbells,
          nutrition_goals:
            body.nutrition_goals !== undefined
              ? normalizeNutritionGoals(body.nutrition_goals)
              : existing.nutrition_goals,
        };
        state.profiles[idx] = updated;
        await persistState(state);
        return jsonResponse({ profile: updated });
      }
      if (method === 'DELETE') {
        if (state.profiles.length <= 1) {
          return jsonResponse({ error: t('En az bir profil bulunmalıdır.') }, 400);
        }
        if (idx === -1) return jsonResponse({ error: t('Profil bulunamadı.') }, 404);
        const removedRoutineIds = new Set(
          state.routines.filter((routine) => routine.profile_id === id).map((routine) => routine.id)
        );
        state.profiles.splice(idx, 1);
        state.routines = state.routines.filter((r) => r.profile_id !== id);
        state.routineVersions = state.routineVersions.filter(
          (version) => !removedRoutineIds.has(version.routine_id)
        );
        state.workouts = state.workouts.filter((w) => w.profile_id !== id);
        state.measurements = state.measurements.filter((m) => m.profile_id !== id);
        state.nutritionLogs = state.nutritionLogs.filter((l) => l.profile_id !== id);
        state.hydrationLogs = state.hydrationLogs.filter((h) => h.profile_id !== id);
        state.calorieBurnLogs = state.calorieBurnLogs.filter((b) => b.profile_id !== id);
        await persistState(state);
        return jsonResponse({ ok: true });
      }
    }

    // ---- Exercises Upload (Data URL) ----
    if (pathname === '/api/exercises/upload' && method === 'POST') {
      if (init?.body instanceof FormData) {
        const file = init.body.get('file');
        if (!(file instanceof File)) {
          return jsonResponse({ error: t('Yüklenecek dosya bulunamadı.') }, 400);
        }
        const videoTypes = new Set(['video/mp4', 'video/quicktime', 'video/webm']);
        const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
        const isVideo = videoTypes.has(file.type);
        if (!isVideo && !imageTypes.has(file.type)) {
          return jsonResponse({ error: t('Desteklenmeyen dosya türü.') }, 400);
        }
        if (isVideo && file.size > 8 * 1024 * 1024) {
          return jsonResponse({ error: t('Tarayıcı modunda video boyutu en fazla 8 MB olabilir.') }, 400);
        }
        const dataUrl = await fileToCompressedDataUrl(file);
        return jsonResponse({ url: dataUrl, kind: isVideo ? 'video' : 'image' }, 201);
      }
      return jsonResponse({ error: t('Geçersiz yükleme isteği.') }, 400);
    }

    // ---- Exercises ----
    if (pathname === '/api/exercises') {
      if (method === 'GET') {
        const includeArchived = sp.get('includeArchived') === 'true' || sp.get('includeArchived') === '1';
        const q = (sp.get('q') || '').trim().toLowerCase();
        const muscle = sp.get('muscle') || '';
        const equipment = sp.get('equipment') || '';
        const customParam = sp.get('custom');
        const limit = sp.get('limit') ? Number(sp.get('limit')) : undefined;

        let list = state.exercises.filter((ex) => includeArchived || !ex.is_archived);
        if (q) {
          const tokens = q.split(/\s+/).filter(Boolean);
          list = list.filter((ex) => tokens.every((t) => ex.title.toLowerCase().includes(t)));
        }
        if (muscle && muscle !== 'all') {
          list = list.filter(
            (ex) => ex.primary_muscle_group === muscle || ex.secondary_muscle_groups.includes(muscle)
          );
        }
        if (equipment && equipment !== 'all') {
          list = list.filter((ex) => ex.equipment === equipment);
        }
        if (customParam === 'true' || customParam === '1') {
          list = list.filter((ex) => ex.is_custom);
        } else if (customParam === 'false' || customParam === '0') {
          list = list.filter((ex) => !ex.is_custom);
        }
        list.sort((a, b) => {
          if (a.is_custom !== b.is_custom) return a.is_custom ? -1 : 1;
          return a.title.localeCompare(b.title);
        });
        if (limit && limit > 0) list = list.slice(0, Math.min(limit, 1000));
        return jsonResponse({ exercises: list });
      }
      if (method === 'POST') {
        const body = await parseJsonBody(init);
        const title = String(body.title || '').trim();
        if (!title) return jsonResponse({ error: t('Egzersiz adı zorunludur.') }, 400);
        const now = new Date().toISOString();
        const ex: ExerciseTemplate = {
          id: typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `custom-${safeUuid()}`,
          title,
          type: typeof body.type === 'string' ? body.type : 'weight_reps',
          primary_muscle_group: typeof body.primary_muscle_group === 'string' ? body.primary_muscle_group : 'other',
          secondary_muscle_groups: Array.isArray(body.secondary_muscle_groups)
            ? body.secondary_muscle_groups.map(String)
            : [],
          equipment: typeof body.equipment === 'string' ? body.equipment : 'other',
          is_custom: true,
          is_archived: false,
          thumbnail_url: typeof body.thumbnail_url === 'string' ? body.thumbnail_url : null,
          video_url: typeof body.video_url === 'string' ? body.video_url : null,
          description: typeof body.description === 'string' ? body.description : null,
          instructions: Array.isArray(body.instructions) ? body.instructions.map(String) : [],
          created_at: now,
        };
        state.exercises.push(ex);
        await persistState(state);
        return jsonResponse({ exercise: ex }, 201);
      }
    }

    const exMatch = /^\/api\/exercises\/([^/]+)$/.exec(pathname);
    if (exMatch) {
      const id = decodeURIComponent(exMatch[1]);
      const idx = state.exercises.findIndex((e) => e.id === id);
      if (method === 'GET') {
        if (idx === -1) return jsonResponse({ error: t('Egzersiz bulunamadı.') }, 404);
        const profileId = resolveProfile(state, sp.get('profileId'));
        const exercise = state.exercises[idx];
        const history = state.workouts
          .filter((w) => w.profile_id === profileId)
          .sort((a, b) => b.start_time.localeCompare(a.start_time))
          .flatMap((w) =>
            w.exercises
              .filter((we) => we.exercise_template_id === id)
              .map((we) => ({
                workout_id: w.id,
                workout_title: w.title,
                start_time: w.start_time,
                notes: we.notes,
                sets: we.sets,
              }))
          )
          .slice(0, 20);
        const pr = computeExercisePRs(state, profileId, [id])[id] || null;
        const stats = computeExerciseStats(state, id, profileId);
        return jsonResponse({ exercise, history, pr, stats });
      }
      if (method === 'PATCH') {
        if (idx === -1) return jsonResponse({ error: t('Egzersiz bulunamadı.') }, 404);
        const body = await parseJsonBody(init);
        const cur = state.exercises[idx];
        const updated: ExerciseTemplate = {
          ...cur,
          title: body.title !== undefined ? String(body.title).trim() || cur.title : cur.title,
          type: typeof body.type === 'string' ? body.type : cur.type,
          primary_muscle_group:
            typeof body.primary_muscle_group === 'string' ? body.primary_muscle_group : cur.primary_muscle_group,
          secondary_muscle_groups: Array.isArray(body.secondary_muscle_groups)
            ? body.secondary_muscle_groups.map(String)
            : cur.secondary_muscle_groups,
          equipment: typeof body.equipment === 'string' ? body.equipment : cur.equipment,
          description:
            body.description !== undefined ? (typeof body.description === 'string' ? body.description : null) : cur.description,
          instructions: Array.isArray(body.instructions) ? body.instructions.map(String) : cur.instructions,
          thumbnail_url:
            body.thumbnail_url !== undefined
              ? typeof body.thumbnail_url === 'string' ? body.thumbnail_url : null
              : cur.thumbnail_url,
          video_url:
            body.video_url !== undefined
              ? typeof body.video_url === 'string' ? body.video_url : null
              : cur.video_url,
          is_archived: typeof body.is_archived === 'boolean' ? body.is_archived : cur.is_archived,
        };
        state.exercises[idx] = updated;
        await persistState(state);
        return jsonResponse({ exercise: updated });
      }
      if (method === 'DELETE') {
        if (idx === -1) return jsonResponse({ error: t('Egzersiz bulunamadı.') }, 404);
        const ex = state.exercises[idx];
        if (!ex.is_custom) {
          return jsonResponse({ error: t('Yalnızca özel hareketler silinebilir.') }, 400);
        }
        const used =
          state.routines.some((r) => r.exercises.some((re) => re.exercise_template_id === id)) ||
          state.workouts.some((w) => w.exercises.some((we) => we.exercise_template_id === id));
        if (used) {
          return jsonResponse(
            { error: t('Bu özel hareket bir rutinde veya geçmiş antrenmanda kullanıldığı için silinemez.') },
            400
          );
        }
        state.exercises.splice(idx, 1);
        await persistState(state);
        return jsonResponse({ ok: true });
      }
    }

    // ---- Routines ----
    if (pathname === '/api/routines/reorder' && method === 'PATCH') {
      const body = await parseJsonBody(init);
      const profileId = String(body.profileId || '');
      const routineIds = Array.isArray(body.routineIds) ? body.routineIds.map(String) : [];
      const now = new Date().toISOString();
      routineIds.forEach((rid, idx) => {
        const r = state.routines.find((x) => x.id === rid && x.profile_id === profileId);
        if (r) {
          r.sort_order = idx;
          r.updated_at = now;
        }
      });
      await persistState(state);
      const routines = state.routines
        .filter((r) => r.profile_id === profileId)
        .sort((a, b) => a.sort_order - b.sort_order || a.title.localeCompare(b.title))
        .map((r) => hydrateRoutine(state, r));
      return jsonResponse({ routines });
    }

    if (pathname === '/api/routines') {
      if (method === 'GET') {
        const profileId = sp.get('profileId');
        const list = (profileId ? state.routines.filter((r) => r.profile_id === profileId) : state.routines)
          .sort((a, b) => a.sort_order - b.sort_order || a.title.localeCompare(b.title))
          .map((r) => hydrateRoutine(state, r));
        return jsonResponse({ routines: list });
      }
      if (method === 'POST') {
        const body = await parseJsonBody(init);
        assertValid(createRoutineSchema, body);
        const profileId = resolveProfile(state, typeof body.profile_id === 'string' ? body.profile_id : undefined);
        const title = String(body.title || '').trim();
          const now = new Date().toISOString();
        const maxSort = state.routines
          .filter((r) => r.profile_id === profileId)
          .reduce((m, r) => Math.max(m, r.sort_order), -1);
        const rawExercises = Array.isArray(body.exercises) ? body.exercises : [];
        const exercises: RoutineExercise[] = rawExercises.map((raw, exIdx) => {
          const ex = raw as Record<string, unknown>;
          const rawSets = Array.isArray(ex.sets) ? ex.sets : [];
          return {
            id: allocIntId(state),
            exercise_template_id: String(ex.exercise_template_id || ''),
            sort_order: exIdx,
            notes: typeof ex.notes === 'string' ? ex.notes : null,
            rest_seconds: Number(ex.rest_seconds ?? 60),
            superset_id: ex.superset_id !== null && ex.superset_id !== undefined ? Number(ex.superset_id) : null,
            sets: rawSets.map((rs, sIdx) => {
              const s = rs as Record<string, unknown>;
              return {
                id: allocIntId(state),
                sort_order: sIdx,
                type: (String(s.type || 'normal') as SetType) || 'normal',
                weight_kg: s.weight_kg !== null && s.weight_kg !== undefined ? Number(s.weight_kg) : null,
                reps: s.reps !== null && s.reps !== undefined ? Number(s.reps) : null,
                rep_range_start: s.rep_range_start !== null && s.rep_range_start !== undefined ? Number(s.rep_range_start) : null,
                rep_range_end: s.rep_range_end !== null && s.rep_range_end !== undefined ? Number(s.rep_range_end) : null,
                duration_seconds: s.duration_seconds !== null && s.duration_seconds !== undefined ? Number(s.duration_seconds) : null,
                distance_meters: s.distance_meters !== null && s.distance_meters !== undefined ? Number(s.distance_meters) : null,
                custom_metric: s.custom_metric !== null && s.custom_metric !== undefined ? Number(s.custom_metric) : null,
              };
            }),
          };
        });
        const routine: Routine = {
          id: typeof body.id === 'string' && body.id.trim() ? body.id.trim() : safeUuid(),
          profile_id: profileId,
          title,
          notes: typeof body.notes === 'string' ? body.notes : null,
          sort_order: maxSort + 1,
          weekdays: normalizeWeekdays(body.weekdays),
          created_at: now,
          updated_at: now,
          exercises,
        };
        state.routines.push(routine);
        await persistState(state);
        return jsonResponse({ routine: hydrateRoutine(state, routine) }, 201);
      }
    }

    const routineVersionsMatch = /^\/api\/routines\/([^/]+)\/versions$/.exec(pathname);
    if (routineVersionsMatch) {
      const routineId = decodeURIComponent(routineVersionsMatch[1]);
      const routine = state.routines.find((item) => item.id === routineId);
      if (!routine) return jsonResponse({ error: t('Rutin bulunamadı.') }, 404);

      if (method === 'GET') {
        const requestedVersionId = sp.get('version_id');
        if (requestedVersionId !== null) {
          const versionId = Number(requestedVersionId);
          if (!Number.isSafeInteger(versionId) || versionId <= 0) {
            return jsonResponse({ error: t('Geçerli bir rutin sürümü gerekli.') }, 400);
          }
          const version = state.routineVersions.find(
            (item) => item.id === versionId && item.routine_id === routineId
          );
          const snapshot = version ? parseRoutineVersionSnapshot(version.snapshot_json) : null;
          if (!version || !snapshot) {
            return jsonResponse({ error: t('Rutin sürümü bulunamadı.') }, 404);
          }
          const exerciseTitles = new Map(state.exercises.map((exercise) => [exercise.id, exercise.title]));
          return jsonResponse({
            version: {
              id: version.id,
              version_number: version.version_number,
              title: version.title,
              exercise_count: version.exercise_count,
              created_at: version.created_at,
              snapshot: {
                ...snapshot,
                exercises: snapshot.exercises.map((exercise) => ({
                  ...exercise,
                  title: exercise.title || exerciseTitles.get(exercise.exercise_template_id),
                })),
              },
            },
          });
        }
        const versions = state.routineVersions
          .filter((version) => version.routine_id === routineId)
          .sort((a, b) => b.version_number - a.version_number || b.id - a.id)
          .map(({ id, version_number, title, exercise_count, created_at }) => ({
            id,
            version_number,
            title,
            exercise_count,
            created_at,
          }));
        return jsonResponse({ versions });
      }

      if (method === 'POST') {
        const body = await parseJsonBody(init);
        const versionId = Number(body.version_id);
        if (!Number.isSafeInteger(versionId) || versionId <= 0) {
          return jsonResponse({ error: t('Geçerli bir rutin sürümü gerekli.') }, 400);
        }
        const version = state.routineVersions.find(
          (item) => item.id === versionId && item.routine_id === routineId
        );
        const snapshot = version ? parseRoutineVersionSnapshot(version.snapshot_json) : null;
        if (!snapshot) return jsonResponse({ error: t('Rutin veya sürüm bulunamadı.') }, 404);

        addRoutineVersion(state, routine);
        const restored: Routine = {
          ...routine,
          title: snapshot.title,
          notes: snapshot.notes,
          sort_order: snapshot.sort_order,
          updated_at: new Date().toISOString(),
          exercises: snapshot.exercises.map((exercise, exerciseIndex) => ({
            ...exercise,
            id: allocIntId(state),
            sort_order: exerciseIndex,
            sets: exercise.sets.map((set, setIndex) => ({
              ...set,
              id: allocIntId(state),
              sort_order: setIndex,
            })),
          })),
        };
        const routineIndex = state.routines.findIndex((item) => item.id === routineId);
        state.routines[routineIndex] = restored;
        await persistState(state);
        return jsonResponse({ routine: hydrateRoutine(state, restored) });
      }
    }

    const routineMatch = /^\/api\/routines\/([^/]+)$/.exec(pathname);
    if (routineMatch) {
      const id = decodeURIComponent(routineMatch[1]);
      const idx = state.routines.findIndex((r) => r.id === id);
      if (method === 'GET') {
        if (idx === -1) return jsonResponse({ error: t('Rutin bulunamadı.') }, 404);
        return jsonResponse({ routine: hydrateRoutine(state, state.routines[idx]) });
      }
      if (method === 'PUT') {
        if (idx === -1) return jsonResponse({ error: t('Rutin bulunamadı.') }, 404);
        const body = await parseJsonBody(init);
        assertValid(updateRoutineSchema, body);
        const cur = state.routines[idx];
        const now = new Date().toISOString();
        let nextExercises = cur.exercises;
        if (Array.isArray(body.exercises)) {
          nextExercises = body.exercises.map((raw, exIdx) => {
            const ex = raw as Record<string, unknown>;
            const rawSets = Array.isArray(ex.sets) ? ex.sets : [];
            return {
              id: allocIntId(state),
              exercise_template_id: String(ex.exercise_template_id || ''),
              sort_order: exIdx,
              notes: typeof ex.notes === 'string' ? ex.notes : null,
              rest_seconds: Number(ex.rest_seconds ?? 60),
              superset_id: ex.superset_id !== null && ex.superset_id !== undefined ? Number(ex.superset_id) : null,
              sets: rawSets.map((rs, sIdx) => {
                const s = rs as Record<string, unknown>;
                return {
                  id: allocIntId(state),
                  sort_order: sIdx,
                  type: (String(s.type || 'normal') as SetType) || 'normal',
                  weight_kg: s.weight_kg !== null && s.weight_kg !== undefined ? Number(s.weight_kg) : null,
                  reps: s.reps !== null && s.reps !== undefined ? Number(s.reps) : null,
                  rep_range_start: s.rep_range_start !== null && s.rep_range_start !== undefined ? Number(s.rep_range_start) : null,
                  rep_range_end: s.rep_range_end !== null && s.rep_range_end !== undefined ? Number(s.rep_range_end) : null,
                  duration_seconds: s.duration_seconds !== null && s.duration_seconds !== undefined ? Number(s.duration_seconds) : null,
                  distance_meters: s.distance_meters !== null && s.distance_meters !== undefined ? Number(s.distance_meters) : null,
                  custom_metric: s.custom_metric !== null && s.custom_metric !== undefined ? Number(s.custom_metric) : null,
                };
              }),
            };
          });
        }
        const updated: Routine = {
          ...cur,
          title: body.title !== undefined ? String(body.title).trim() || cur.title : cur.title,
          notes: body.notes !== undefined ? (typeof body.notes === 'string' ? body.notes : null) : cur.notes,
          sort_order: body.sort_order !== undefined ? Number(body.sort_order) : cur.sort_order,
          weekdays: body.weekdays !== undefined ? normalizeWeekdays(body.weekdays) : cur.weekdays,
          updated_at: now,
          exercises: nextExercises,
        };
        if (
          JSON.stringify(routineVersionSnapshot(cur)) !==
          JSON.stringify(routineVersionSnapshot(updated))
        ) {
          addRoutineVersion(state, cur);
        }
        state.routines[idx] = updated;
        await persistState(state);
        return jsonResponse({ routine: hydrateRoutine(state, updated) });
      }
      if (method === 'DELETE') {
        if (idx === -1) return jsonResponse({ error: t('Rutin bulunamadı.') }, 404);
        state.routines.splice(idx, 1);
        state.routineVersions = state.routineVersions.filter(
          (version) => version.routine_id !== id
        );
        for (const w of state.workouts) {
          if (w.routine_id === id) w.routine_id = null;
        }
        await persistState(state);
        return jsonResponse({ ok: true });
      }
    }

    // ---- Workouts ----
    if (pathname === '/api/workouts') {
      if (method === 'GET') {
        const profileId = resolveProfile(state, sp.get('profileId'));
        const limit = Math.min(Math.max(1, Number(sp.get('limit') || 30)), 100);
        const offset = Math.max(0, Number(sp.get('offset') || 0));
        const all = state.workouts
          .filter((w) => w.profile_id === profileId)
          .sort((a, b) => b.start_time.localeCompare(a.start_time));
        const page = all.slice(offset, offset + limit).map((w) => hydrateWorkout(state, w));
        return jsonResponse({ workouts: page, total: all.length });
      }
      if (method === 'POST') {
        const body = await parseJsonBody(init);
        assertValid(createWorkoutSchema, body);
        const profileId = resolveProfile(state, typeof body.profile_id === 'string' ? body.profile_id : undefined);
        const title = String(body.title || '').trim();
        const startTime = String(body.start_time || '');
        const endTime = String(body.end_time || '');
        const now = new Date().toISOString();
        const exMap = new Map(state.exercises.map((e) => [e.id, e]));
        const rawExercises = Array.isArray(body.exercises) ? body.exercises : [];
        const exercises: WorkoutExercise[] = rawExercises.map((raw, exIdx) => {
          const ex = raw as Record<string, unknown>;
          const exId = String(ex.exercise_template_id || '');
          const tpl = exMap.get(exId);
          const rawSets = Array.isArray(ex.sets) ? ex.sets : [];
          return {
            id: allocIntId(state),
            exercise_template_id: exId,
            title: typeof ex.title === 'string' && ex.title ? ex.title : tpl?.title || t('Egzersiz'),
            sort_order: exIdx,
            notes: typeof ex.notes === 'string' ? ex.notes : null,
            superset_id: ex.superset_id !== null && ex.superset_id !== undefined ? Number(ex.superset_id) : null,
            sets: rawSets.map((rs, sIdx) => {
              const s = rs as Record<string, unknown>;
              return {
                id: allocIntId(state),
                sort_order: sIdx,
                type: (String(s.type || 'normal') as SetType) || 'normal',
                weight_kg: s.weight_kg !== null && s.weight_kg !== undefined ? Number(s.weight_kg) : null,
                reps: s.reps !== null && s.reps !== undefined ? Number(s.reps) : null,
                duration_seconds: s.duration_seconds !== null && s.duration_seconds !== undefined ? Number(s.duration_seconds) : null,
                distance_meters: s.distance_meters !== null && s.distance_meters !== undefined ? Number(s.distance_meters) : null,
                rpe: s.rpe !== null && s.rpe !== undefined ? Number(s.rpe) : null,
                custom_metric: s.custom_metric !== null && s.custom_metric !== undefined ? Number(s.custom_metric) : null,
                completed: s.completed !== false,
              };
            }),
          };
        });

        const routineId = typeof body.routine_id === 'string' && body.routine_id ? body.routine_id : null;
        const workout: Workout = {
          id: safeUuid(),
          profile_id: profileId,
          routine_id: routineId,
          title,
          description: typeof body.description === 'string' ? body.description : null,
          calories_burned: sanitizeCaloriesBurned(body.calories_burned),
          start_time: startTime,
          end_time: endTime,
          created_at: now,
          updated_at: now,
          exercises,
        };
        state.workouts.unshift(workout);

        if (body.updateRoutine && routineId) {
          const rIdx = state.routines.findIndex((r) => r.id === routineId);
          if (rIdx !== -1) {
            const existingRoutine = state.routines[rIdx];
            if (Array.isArray(body.routineExercises)) {
              existingRoutine.exercises = body.routineExercises.map((raw, exIdx) => {
                const ex = raw as Record<string, unknown>;
                const rawSets = Array.isArray(ex.sets) ? ex.sets : [];
                return {
                  id: allocIntId(state),
                  exercise_template_id: String(ex.exercise_template_id || ''),
                  sort_order: exIdx,
                  notes: typeof ex.notes === 'string' ? ex.notes : null,
                  rest_seconds: Number(ex.rest_seconds ?? 60),
                  superset_id: ex.superset_id !== null && ex.superset_id !== undefined ? Number(ex.superset_id) : null,
                  sets: rawSets.map((rs, sIdx) => {
                    const s = rs as Record<string, unknown>;
                    return {
                      id: allocIntId(state),
                      sort_order: sIdx,
                      type: (String(s.type || 'normal') as SetType) || 'normal',
                      weight_kg: s.weight_kg !== null && s.weight_kg !== undefined ? Number(s.weight_kg) : null,
                      reps: s.reps !== null && s.reps !== undefined ? Number(s.reps) : null,
                      rep_range_start: s.rep_range_start !== null && s.rep_range_start !== undefined ? Number(s.rep_range_start) : null,
                      rep_range_end: s.rep_range_end !== null && s.rep_range_end !== undefined ? Number(s.rep_range_end) : null,
                      duration_seconds: s.duration_seconds !== null && s.duration_seconds !== undefined ? Number(s.duration_seconds) : null,
                      distance_meters: s.distance_meters !== null && s.distance_meters !== undefined ? Number(s.distance_meters) : null,
                      custom_metric: s.custom_metric !== null && s.custom_metric !== undefined ? Number(s.custom_metric) : null,
                    };
                  }),
                };
              });
            }
            existingRoutine.updated_at = now;
          }
        }

        await persistState(state);
        return jsonResponse({ workout: hydrateWorkout(state, workout) }, 201);
      }
    }

    const workoutMatch = /^\/api\/workouts\/([^/]+)$/.exec(pathname);
    if (workoutMatch) {
      const id = decodeURIComponent(workoutMatch[1]);
      const idx = state.workouts.findIndex((w) => w.id === id);
      if (method === 'GET') {
        if (idx === -1) return jsonResponse({ error: t('Antrenman bulunamadı.') }, 404);
        return jsonResponse({ workout: hydrateWorkout(state, state.workouts[idx]) });
      }
      if (method === 'PUT') {
        if (idx === -1) return jsonResponse({ error: t('Antrenman bulunamadı.') }, 404);
        const body = await parseJsonBody(init);
        assertValid(updateWorkoutSchema, body);
        const cur = state.workouts[idx];
        const exMap = new Map(state.exercises.map((e) => [e.id, e]));
        let nextExercises = cur.exercises;
        if (Array.isArray(body.exercises)) {
          nextExercises = body.exercises.map((raw, exIdx) => {
            const ex = raw as Record<string, unknown>;
            const exId = String(ex.exercise_template_id || '');
            const tpl = exMap.get(exId);
            const rawSets = Array.isArray(ex.sets) ? ex.sets : [];
            return {
              id: allocIntId(state),
              exercise_template_id: exId,
              title: typeof ex.title === 'string' && ex.title ? ex.title : tpl?.title || t('Egzersiz'),
              sort_order: exIdx,
              notes: typeof ex.notes === 'string' ? ex.notes : null,
              superset_id: ex.superset_id !== null && ex.superset_id !== undefined ? Number(ex.superset_id) : null,
              sets: rawSets.map((rs, sIdx) => {
                const s = rs as Record<string, unknown>;
                return {
                  id: allocIntId(state),
                  sort_order: sIdx,
                  type: (String(s.type || 'normal') as SetType) || 'normal',
                  weight_kg: s.weight_kg !== null && s.weight_kg !== undefined ? Number(s.weight_kg) : null,
                  reps: s.reps !== null && s.reps !== undefined ? Number(s.reps) : null,
                  duration_seconds: s.duration_seconds !== null && s.duration_seconds !== undefined ? Number(s.duration_seconds) : null,
                  distance_meters: s.distance_meters !== null && s.distance_meters !== undefined ? Number(s.distance_meters) : null,
                  rpe: s.rpe !== null && s.rpe !== undefined ? Number(s.rpe) : null,
                  custom_metric: s.custom_metric !== null && s.custom_metric !== undefined ? Number(s.custom_metric) : null,
                  completed: s.completed !== false,
                };
              }),
            };
          });
        }
        const updated: Workout = {
          ...cur,
          title: body.title !== undefined ? String(body.title).trim() || cur.title : cur.title,
          description:
            body.description !== undefined
              ? typeof body.description === 'string'
                ? body.description
                : null
              : cur.description,
          calories_burned:
            body.calories_burned !== undefined
              ? sanitizeCaloriesBurned(body.calories_burned)
              : cur.calories_burned ?? null,
          start_time: typeof body.start_time === 'string' ? body.start_time : cur.start_time,
          end_time: typeof body.end_time === 'string' ? body.end_time : cur.end_time,
          updated_at: new Date().toISOString(),
          exercises: nextExercises,
        };
        state.workouts[idx] = updated;
        await persistState(state);
        return jsonResponse({ workout: hydrateWorkout(state, updated) });
      }
      if (method === 'DELETE') {
        if (idx === -1) return jsonResponse({ error: t('Antrenman bulunamadı.') }, 404);
        state.workouts.splice(idx, 1);
        await persistState(state);
        return jsonResponse({ ok: true });
      }
    }

    // ---- Previous Sets & PRs ----
    if (pathname === '/api/previous-sets' && method === 'GET') {
      const profileId = resolveProfile(state, sp.get('profileId'));
      const routineId = sp.get('routineId')?.trim() || null;
      const ids = (sp.get('exerciseIds') || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const profileWorkouts = state.workouts
        .filter((w) => w.profile_id === profileId)
        .sort((a, b) => b.start_time.localeCompare(a.start_time));
      const previousSets: Record<string, WorkoutSet[]> = {};
      for (const exId of ids) {
        let found: WorkoutSet[] | null = null;
        if (routineId) {
          for (const w of profileWorkouts) {
            if (w.routine_id !== routineId) continue;
            const match = w.exercises.find((we) => we.exercise_template_id === exId);
            if (match) {
              found = match.sets;
              break;
            }
          }
        }
        if (!found) {
          for (const w of profileWorkouts) {
            const match = w.exercises.find((we) => we.exercise_template_id === exId);
            if (match) {
              found = match.sets;
              break;
            }
          }
        }
        previousSets[exId] = found ?? [];
      }
      const prs = computeExercisePRs(state, profileId, ids);
      return jsonResponse({ previousSets, prs });
    }

    // ---- Stats & Audit ----
    if (pathname === '/api/stats' && method === 'GET') {
      const profileId = resolveProfile(state, sp.get('profileId'));
      const weeks = Number(sp.get('weeks') || 12);
      return jsonResponse(computeProfileStats(state, profileId, weeks));
    }

    if (pathname === '/api/audit' && method === 'GET') {
      const profileId = resolveProfile(state, sp.get('profileId'));
      return jsonResponse({ items: computeAuditProgression(state, profileId) });
    }

    if (pathname === '/api/audit/apply' && method === 'POST') {
      const body = await parseJsonBody(init);
      const routineId = String(body.routine_id || '').trim();
      const exerciseTemplateId = String(body.exercise_template_id || '').trim();
      const newWeightKg = Math.round(Number(body.new_weight_kg) * 100) / 100;
      if (!routineId || !exerciseTemplateId || !Number.isFinite(newWeightKg) || newWeightKg <= 0) {
        return jsonResponse({ error: t('Geçersiz parametreler.') }, 400);
      }
      const routine = state.routines.find((r) => r.id === routineId);
      if (!routine) return jsonResponse({ error: t('Rutin bulunamadı.') }, 404);
      let updatedSets = 0;
      for (const ex of routine.exercises) {
        if (ex.exercise_template_id !== exerciseTemplateId) continue;
        const hasWorking = ex.sets.some((s) => s.type !== 'warmup');
        for (const s of ex.sets) {
          if (!hasWorking || s.type !== 'warmup') {
            s.weight_kg = newWeightKg;
            updatedSets++;
          }
        }
      }
      if (updatedSets === 0) return jsonResponse({ error: t('Hareket bulunamadı.') }, 404);
      routine.updated_at = new Date().toISOString();
      await persistState(state);
      return jsonResponse({ ok: true, updatedSets, routine: hydrateRoutine(state, routine) });
    }

    // ---- System Info ----
    if (pathname === '/api/system/info' && method === 'GET') {
      return jsonResponse({
        mode: 'browser',
        isLocal: false,
        isDemoData: Boolean(state.isDemoData),
        counts: {
          profiles: state.profiles.length,
          exercises: state.exercises.length,
          images: state.exercises.filter((e) => Boolean(e.thumbnail_url)).length,
          videos: state.exercises.filter((e) => Boolean(e.video_url)).length,
          routines: state.routines.length,
          workouts: state.workouts.length,
        },
      });
    }

    // ---- Backup Export / Restore ----
    if (pathname === '/api/backup') {
      if (method === 'GET') {
        const workoutsByProfile: Record<string, Workout[]> = {};
        const bodyMeasurementsByProfile: Record<string, BodyMeasurement[]> = {};
        const nutritionLogsByProfile: Record<string, NutritionLogEntry[]> = {};
        const hydrationLogsByProfile: Record<string, HydrationLogEntry[]> = {};
        const calorieBurnLogsByProfile: Record<string, CalorieBurnLogEntry[]> = {};
        for (const p of state.profiles) {
          workoutsByProfile[p.id] = state.workouts
            .filter((w) => w.profile_id === p.id)
            .sort((a, b) => b.start_time.localeCompare(a.start_time))
            .map((w) => hydrateWorkout(state, w));
          bodyMeasurementsByProfile[p.id] = state.measurements
            .filter((m) => m.profile_id === p.id)
            .sort((a, b) => a.date_key.localeCompare(b.date_key));
          nutritionLogsByProfile[p.id] = state.nutritionLogs
            .filter((l) => l.profile_id === p.id)
            .sort((a, b) => a.date_key.localeCompare(b.date_key) || a.id - b.id);
          hydrationLogsByProfile[p.id] = state.hydrationLogs
            .filter((h) => h.profile_id === p.id)
            .sort((a, b) => a.date_key.localeCompare(b.date_key) || a.id - b.id);
          calorieBurnLogsByProfile[p.id] = state.calorieBurnLogs
            .filter((b) => b.profile_id === p.id)
            .sort((a, b) => a.date_key.localeCompare(b.date_key) || a.id - b.id);
        }
        const payload = {
          exported_at: new Date().toISOString(),
          profiles: state.profiles,
          gyms: state.gyms,
          exercises: state.exercises,
          routines: state.routines.map((r) => hydrateRoutine(state, r)),
          routineVersions: state.routineVersions,
          workoutsByProfile,
          foods: state.foods.filter((f) => f.source !== 'seed' || f.is_archived),
          recipeItems: state.recipeItems,
          bodyMeasurementsByProfile,
          nutritionLogsByProfile,
          hydrationLogsByProfile,
          calorieBurnLogsByProfile,
        };
        return jsonResponse(payload, 200, {
          'Content-Disposition': `attachment; filename="platelog-backup-${new Date().toISOString().slice(0, 10)}.json"`,
        });
      }
      if (method === 'POST') {
        const body = await parseJsonBody(init);
        const now = new Date().toISOString();
        const summary = {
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

        if (Array.isArray(body.gyms)) {
          for (const raw of body.gyms) {
            if (!raw || typeof raw !== 'object') continue;
            const g = raw as Record<string, unknown>;
            const gid = typeof g.id === 'string' ? g.id.trim() : '';
            const gname = typeof g.name === 'string' ? g.name.trim() : '';
            if (!gid || !gname) continue;
            const backupGym: Gym = {
              id: gid,
              name: gname,
              plate_inventory: Array.isArray(g.plate_inventory)
                ? normalizePlateInventory(g.plate_inventory)
                : DEFAULT_PLATE_INVENTORY.map((x) => ({ ...x })),
              bar_inventory:
                Array.isArray(g.bar_inventory) && normalizeBarInventory(g.bar_inventory).length > 0
                  ? normalizeBarInventory(g.bar_inventory)
                  : DEFAULT_BAR_INVENTORY.map((x) => ({ ...x })),
              station_presets: Array.isArray(g.station_presets)
                ? normalizeStationPresets(g.station_presets)
                : DEFAULT_STATION_PRESETS.map((x) => ({ ...x, plates_per_side: [...x.plates_per_side] })),
              fixed_dumbbells: typeof g.fixed_dumbbells === 'boolean' ? g.fixed_dumbbells : false,
              created_at: typeof g.created_at === 'string' && g.created_at ? g.created_at : now,
            };
            const gidx = state.gyms.findIndex((x) => x.id === gid);
            if (gidx >= 0) state.gyms[gidx] = backupGym;
            else state.gyms.push(backupGym);
            summary.gyms++;
          }
        }

        if (Array.isArray(body.profiles)) {
          for (const raw of body.profiles) {
            if (!raw || typeof raw !== 'object') continue;
            const p = raw as Record<string, unknown>;
            const id = typeof p.id === 'string' ? p.id.trim() : '';
            const name = typeof p.name === 'string' ? p.name.trim() : '';
            if (!id || !name) continue;
            const nextProfile: Profile = {
              id,
              name,
              avatar_color: typeof p.avatar_color === 'string' ? p.avatar_color : '#3b82f6',
              theme: p.theme === 'dark' ? 'dark' : 'light',
              active_gym_id:
                typeof p.active_gym_id === 'string' &&
                state.gyms.some((x) => x.id === p.active_gym_id)
                  ? p.active_gym_id
                  : state.gyms[0]?.id ?? 'home',
              fixed_dumbbells: typeof p.fixed_dumbbells === 'boolean' ? p.fixed_dumbbells : false,
              plate_inventory: Array.isArray(p.plate_inventory)
                ? normalizePlateInventory(p.plate_inventory)
                : DEFAULT_PLATE_INVENTORY.map((x) => ({ ...x })),
              bar_inventory:
                Array.isArray(p.bar_inventory) && normalizeBarInventory(p.bar_inventory).length > 0
                  ? normalizeBarInventory(p.bar_inventory)
                  : DEFAULT_BAR_INVENTORY.map((x) => ({ ...x })),
              station_presets: Array.isArray(p.station_presets)
                ? normalizeStationPresets(p.station_presets)
                : DEFAULT_STATION_PRESETS.map((x) => ({ ...x, plates_per_side: [...x.plates_per_side] })),
              nutrition_goals: p.nutrition_goals
                ? normalizeNutritionGoals(p.nutrition_goals)
                : { ...DEFAULT_NUTRITION_GOALS },
              created_at: typeof p.created_at === 'string' && p.created_at ? p.created_at : now,
            };
            const idx = state.profiles.findIndex((x) => x.id === id);
            if (idx >= 0) state.profiles[idx] = nextProfile;
            else state.profiles.push(nextProfile);
            summary.profiles++;
          }
        }

        if (Array.isArray(body.exercises)) {
          for (const raw of body.exercises) {
            if (!raw || typeof raw !== 'object') continue;
            const ex = raw as Record<string, unknown>;
            const id = typeof ex.id === 'string' ? ex.id.trim() : '';
            const title = typeof ex.title === 'string' ? ex.title.trim() : '';
            if (!id || !title) continue;
            const nextEx: ExerciseTemplate = {
              id,
              title,
              type: typeof ex.type === 'string' ? ex.type : 'weight_reps',
              primary_muscle_group: typeof ex.primary_muscle_group === 'string' ? ex.primary_muscle_group : 'other',
              secondary_muscle_groups: Array.isArray(ex.secondary_muscle_groups)
                ? ex.secondary_muscle_groups.map(String)
                : [],
              equipment: typeof ex.equipment === 'string' ? ex.equipment : 'none',
              is_custom: Boolean(ex.is_custom),
              is_archived: Boolean(ex.is_archived),
              thumbnail_url: typeof ex.thumbnail_url === 'string' ? ex.thumbnail_url : null,
              video_url: typeof ex.video_url === 'string' ? ex.video_url : null,
              description: typeof ex.description === 'string' ? ex.description : null,
              instructions: Array.isArray(ex.instructions) ? ex.instructions.map(String) : [],
              created_at: typeof ex.created_at === 'string' && ex.created_at ? ex.created_at : now,
            };
            const idx = state.exercises.findIndex((x) => x.id === id);
            if (idx >= 0) state.exercises[idx] = nextEx;
            else state.exercises.push(nextEx);
            summary.exercises++;
          }
        }

        if (Array.isArray(body.routines)) {
          for (const raw of body.routines) {
            if (!raw || typeof raw !== 'object') continue;
            if (!(raw as Routine).id || !(raw as Routine).profile_id || !(raw as Routine).title) continue;
            const r = withWeekdays(raw as Routine);
            const idx = state.routines.findIndex((x) => x.id === r.id);
            if (idx >= 0) state.routines[idx] = r;
            else state.routines.push(r);
            summary.routines++;
          }
        }

        if (Array.isArray(body.routineVersions) && Array.isArray(body.routines)) {
          const importedRoutineIds = new Set(
            body.routines.flatMap((raw: unknown) => {
              if (!raw || typeof raw !== 'object') return [];
              const id = (raw as Record<string, unknown>).id;
              return typeof id === 'string' && id.trim() ? [id.trim()] : [];
            })
          );
          state.routineVersions = state.routineVersions.filter(
            (version) => !importedRoutineIds.has(version.routine_id)
          );
          const fallbackVersionNumbers = new Map<string, number>();
          for (const raw of body.routineVersions) {
            if (!raw || typeof raw !== 'object') continue;
            const row = raw as Record<string, unknown>;
            const routineId = typeof row.routine_id === 'string' ? row.routine_id.trim() : '';
            const snapshot = parseRoutineVersionSnapshot(row.snapshot_json);
            if (!routineId || !importedRoutineIds.has(routineId) || !snapshot) continue;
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
            state.routineVersions.push({
              id: allocIntId(state),
              routine_id: routineId,
              version_number: versionNumber,
              title: snapshot.title,
              exercise_count: snapshot.exercises.length,
              snapshot_json: JSON.stringify(snapshot),
              created_at: typeof row.created_at === 'string' ? row.created_at : now,
            });
          }
          for (const routineId of importedRoutineIds) {
            const versions = state.routineVersions
              .filter((version) => version.routine_id === routineId)
              .sort((a, b) => b.version_number - a.version_number || b.id - a.id);
            const keepIds = new Set(versions.slice(0, MAX_ROUTINE_VERSIONS).map((version) => version.id));
            state.routineVersions = state.routineVersions.filter(
              (version) => version.routine_id !== routineId || keepIds.has(version.id)
            );
          }
        }

        if (body.workoutsByProfile && typeof body.workoutsByProfile === 'object') {
          for (const [fallbackPid, list] of Object.entries(body.workoutsByProfile as Record<string, unknown[]>)) {
            if (!Array.isArray(list)) continue;
            for (const raw of list) {
              if (!raw || typeof raw !== 'object') continue;
              const w = raw as Workout;
              if (!w.id || !w.title || !w.start_time) continue;
              const item: Workout = {
                ...w,
                profile_id: w.profile_id || fallbackPid,
                calories_burned: sanitizeCaloriesBurned(w.calories_burned),
              };
              const idx = state.workouts.findIndex((x) => x.id === item.id);
              if (idx >= 0) state.workouts[idx] = item;
              else state.workouts.push(item);
              summary.workouts++;
            }
          }
        }

        if (Array.isArray(body.foods)) {
          for (const raw of body.foods) {
            if (!raw || typeof raw !== 'object') continue;
            const f = raw as FoodItem;
            if (!f.id || !f.name) continue;
            const idx = state.foods.findIndex((x) => x.id === f.id);
            if (idx >= 0) state.foods[idx] = f;
            else state.foods.push(f);
            summary.foods++;
          }
        }

        if (Array.isArray(body.recipeItems)) {
          const byRecipe = new Map<string, RecipeIngredientItem[]>();
          for (const raw of body.recipeItems) {
            if (!raw || typeof raw !== 'object') continue;
            const it = raw as RecipeIngredientItem;
            if (!it.recipe_food_id) continue;
            const arr = byRecipe.get(it.recipe_food_id) ?? [];
            arr.push(it);
            byRecipe.set(it.recipe_food_id, arr);
          }
          for (const [rid, items] of byRecipe.entries()) {
            state.recipeItems = state.recipeItems.filter((x) => x.recipe_food_id !== rid);
            state.recipeItems.push(...items.map((it) => ({ ...it, id: allocIntId(state) })));
          }
        }

        if (body.bodyMeasurementsByProfile && typeof body.bodyMeasurementsByProfile === 'object') {
          for (const [fallbackPid, list] of Object.entries(
            body.bodyMeasurementsByProfile as Record<string, unknown[]>
          )) {
            if (!Array.isArray(list)) continue;
            for (const raw of list) {
              if (!raw || typeof raw !== 'object') continue;
              const m = raw as BodyMeasurement;
              const pid = m.profile_id || fallbackPid;
              if (!pid || !m.date_key || !Number.isFinite(Number(m.weight_kg))) continue;
              const idx = state.measurements.findIndex(
                (x) => x.profile_id === pid && x.date_key === m.date_key
              );
              const nextM: BodyMeasurement = {
                ...m,
                id: idx >= 0 ? state.measurements[idx].id : allocIntId(state),
                profile_id: pid,
              };
              if (idx >= 0) state.measurements[idx] = nextM;
              else state.measurements.push(nextM);
              summary.measurements++;
            }
          }
        }

        if (body.nutritionLogsByProfile && typeof body.nutritionLogsByProfile === 'object') {
          const cleared = new Set<string>();
          for (const [fallbackPid, list] of Object.entries(
            body.nutritionLogsByProfile as Record<string, unknown[]>
          )) {
            if (!Array.isArray(list)) continue;
            for (const raw of list) {
              if (!raw || typeof raw !== 'object') continue;
              const l = raw as NutritionLogEntry;
              const pid = l.profile_id || fallbackPid;
              if (!pid || !l.date_key) continue;
              const ck = `${pid}|${l.date_key}`;
              if (!cleared.has(ck)) {
                state.nutritionLogs = state.nutritionLogs.filter(
                  (x) => !(x.profile_id === pid && x.date_key === l.date_key)
                );
                cleared.add(ck);
              }
              state.nutritionLogs.push({ ...l, id: allocIntId(state), profile_id: pid });
              summary.nutritionLogs++;
            }
          }
        }

        if (body.hydrationLogsByProfile && typeof body.hydrationLogsByProfile === 'object') {
          const cleared = new Set<string>();
          for (const [fallbackPid, list] of Object.entries(
            body.hydrationLogsByProfile as Record<string, unknown[]>
          )) {
            if (!Array.isArray(list)) continue;
            for (const raw of list) {
              if (!raw || typeof raw !== 'object') continue;
              const h = raw as HydrationLogEntry;
              const pid = h.profile_id || fallbackPid;
              if (!pid || !h.date_key || !(Number(h.amount_ml) > 0)) continue;
              const ck = `${pid}|${h.date_key}`;
              if (!cleared.has(ck)) {
                state.hydrationLogs = state.hydrationLogs.filter(
                  (x) => !(x.profile_id === pid && x.date_key === h.date_key)
                );
                cleared.add(ck);
              }
              state.hydrationLogs.push({ ...h, id: allocIntId(state), profile_id: pid });
              summary.hydrationLogs++;
            }
          }
        }

        if (body.calorieBurnLogsByProfile && typeof body.calorieBurnLogsByProfile === 'object') {
          const cleared = new Set<string>();
          for (const [fallbackPid, list] of Object.entries(
            body.calorieBurnLogsByProfile as Record<string, unknown[]>
          )) {
            if (!Array.isArray(list)) continue;
            for (const raw of list) {
              if (!raw || typeof raw !== 'object') continue;
              const b = raw as CalorieBurnLogEntry;
              const pid = b.profile_id || fallbackPid;
              const title = typeof b.title === 'string' ? b.title.trim() : '';
              const calories = Math.round(Number(b.calories));
              if (!pid || !b.date_key || !title || !Number.isFinite(calories) || calories <= 0) continue;
              const ck = `${pid}|${b.date_key}`;
              if (!cleared.has(ck)) {
                state.calorieBurnLogs = state.calorieBurnLogs.filter(
                  (x) => !(x.profile_id === pid && x.date_key === b.date_key)
                );
                cleared.add(ck);
              }
              state.calorieBurnLogs.push({
                ...b,
                id: allocIntId(state),
                profile_id: pid,
                title: title.slice(0, 120),
                calories,
              });
              summary.calorieBurnLogs++;
            }
          }
        }

        state.isDemoData = false;
        await persistState(state);
        return jsonResponse({ ok: true, summary });
      }
    }

    // ---- Body Measurements ----
    if (pathname === '/api/measurements') {
      if (method === 'GET') {
        const profileId = resolveProfile(state, sp.get('profileId'));
        const days = sp.get('days') ? Number(sp.get('days')) : undefined;
        return jsonResponse(getMeasurementsSummary(state, profileId, days));
      }
      if (method === 'POST') {
        const body = await parseJsonBody(init);
        const profileId = resolveProfile(state, typeof body.profile_id === 'string' ? body.profile_id : undefined);
        const dateKey =
          typeof body.date_key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date_key.trim())
            ? body.date_key.trim()
            : getLocalDateKey();
        const weightKg = roundTo(Number(body.weight_kg), 2);
        if (!Number.isFinite(weightKg) || weightKg < 20 || weightKg > 350) {
          return jsonResponse({ error: t('Geçerli bir kilo değeri girin (20-350 kg).') }, 400);
        }
        const now = new Date().toISOString();
        const idx = state.measurements.findIndex(
          (m) => m.profile_id === profileId && m.date_key === dateKey
        );
        const bf =
          body.body_fat_pct !== null && body.body_fat_pct !== undefined && body.body_fat_pct !== ''
            ? roundTo(Number(body.body_fat_pct), 1)
            : null;
        const waist =
          body.waist_cm !== null && body.waist_cm !== undefined && body.waist_cm !== ''
            ? roundTo(Number(body.waist_cm), 1)
            : null;
        const measurement: BodyMeasurement = {
          id: idx >= 0 ? state.measurements[idx].id : allocIntId(state),
          profile_id: profileId,
          date_key: dateKey,
          weight_kg: weightKg,
          body_fat_pct: bf !== null && Number.isFinite(bf) ? bf : null,
          waist_cm: waist !== null && Number.isFinite(waist) ? waist : null,
          notes: typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim() : null,
          measured_at: typeof body.measured_at === 'string' && body.measured_at ? body.measured_at : now,
          created_at: idx >= 0 ? state.measurements[idx].created_at : now,
        };
        if (idx >= 0) state.measurements[idx] = measurement;
        else state.measurements.push(measurement);
        await persistState(state);
        return jsonResponse({ measurement }, 201);
      }
    }

    const measMatch = /^\/api\/measurements\/(\d+)$/.exec(pathname);
    if (measMatch && method === 'DELETE') {
      const id = Number(measMatch[1]);
      const profileId = sp.get('profileId')?.trim();
      const before = state.measurements.length;
      state.measurements = state.measurements.filter(
        (m) => !(m.id === id && (!profileId || m.profile_id === profileId))
      );
      if (state.measurements.length === before) {
        return jsonResponse({ error: t('Kayıt bulunamadı.') }, 404);
      }
      await persistState(state);
      return jsonResponse({ ok: true });
    }

    // ---- External Foods (Open Food Facts Search-a-licious + fallback) ----
    if (pathname === '/api/foods/external') {
      if (method === 'GET') {
        const barcode = sp.get('barcode')?.trim();
        const q = sp.get('q')?.trim();

        if (barcode) {
          const local = state.foods.find((f) => f.barcode === barcode && !f.is_archived) || null;
          if (local) return jsonResponse({ local_food: local, candidates: [] });
          try {
            const candidate = await lookupExternalBarcode(barcode);
            return jsonResponse({ local_food: null, candidates: candidate ? [candidate] : [] });
          } catch (err) {
            if (err instanceof UpstreamSearchError) {
              return jsonResponse({ error: err.message, candidates: [] }, err.status);
            }
            return jsonResponse({ error: t('Online barkod araması sırasında bağlantı hatası oluştu.'), candidates: [] }, 502);
          }
        }

        if (!q || q.length < 2) return jsonResponse({ candidates: [] });
        try {
          const candidates = await searchExternalFoods(q);
          return jsonResponse({ candidates });
        } catch (err) {
          if (err instanceof UpstreamSearchError) {
            return jsonResponse({ error: err.message, candidates: [] }, err.status);
          }
          return jsonResponse({ error: t('Online besin araması sırasında beklenmeyen bir hata oluştu.'), candidates: [] }, 502);
        }
      }

      if (method === 'POST') {
        const body = await parseJsonBody(init);
        const candidate = body.candidate as ExternalFoodCandidate | undefined;
        if (!candidate || !candidate.name) {
          return jsonResponse({ error: t('Geçersiz ürün verisi.') }, 400);
        }
        const cleanBarcode = candidate.barcode?.trim() || null;
        const now = new Date().toISOString();
        if (cleanBarcode) {
          const existing = state.foods.find((f) => f.barcode === cleanBarcode);
          if (existing) {
            existing.is_archived = false;
            existing.updated_at = now;
            await persistState(state);
            return jsonResponse({ food: existing }, 201);
          }
        }
        const slug = cleanBarcode
          ? `off_${cleanBarcode}`
          : `off_${candidate.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 32)}_${Math.random().toString(16).slice(2, 6)}`;
        const food: FoodItem = {
          id: slug,
          name: candidate.name.trim(),
          brand: candidate.brand?.trim() || null,
          barcode: cleanBarcode,
          category: candidate.category || 'snack',
          source: 'openfoodfacts',
          base_unit: candidate.base_unit === 'ml' ? 'ml' : 'g',
          calories_per_100: Math.max(0, Number(candidate.calories_per_100) || 0),
          protein_per_100: Math.max(0, Number(candidate.protein_per_100) || 0),
          carbs_per_100: Math.max(0, Number(candidate.carbs_per_100) || 0),
          fat_per_100: Math.max(0, Number(candidate.fat_per_100) || 0),
          fiber_per_100: Math.max(0, Number(candidate.fiber_per_100) || 0),
          servings: normalizeServings(candidate.servings),
          is_archived: false,
          created_at: now,
          updated_at: now,
        };
        const idx = state.foods.findIndex((f) => f.id === slug);
        if (idx >= 0) state.foods[idx] = food;
        else state.foods.push(food);
        await persistState(state);
        return jsonResponse({ food }, 201);
      }
    }

    // ---- Foods & Recipes ----
    const saveRecipe = (body: Record<string, unknown>, explicitId?: string): RecipeFoodItem => {
      const name = String(body.name || '').trim();
      if (!name) throw new Error(t('Tarif adı zorunludur.'));
      const rawItems = Array.isArray(body.items) ? body.items : [];
      if (rawItems.length === 0) throw new Error(t('Tarife en az bir malzeme ekleyin.'));

      const normalizedItems = rawItems.map((raw, idx) => {
        const it = raw as Record<string, unknown>;
        const grams = Math.max(1, roundTo(Number(it.grams) || 0, 1));
        return {
          id: allocIntId(state),
          ingredient_food_id: typeof it.ingredient_food_id === 'string' && it.ingredient_food_id ? it.ingredient_food_id : null,
          ingredient_name: String(it.ingredient_name || '').trim() || t('Malzeme'),
          serving_label: String(it.serving_label || '').trim() || `${grams} g`,
          serving_qty: Number(it.serving_qty) > 0 ? Number(it.serving_qty) : 1,
          grams,
          calories: Math.max(0, Number(it.calories) || 0),
          protein_g: Math.max(0, Number(it.protein_g) || 0),
          carbs_g: Math.max(0, Number(it.carbs_g) || 0),
          fat_g: Math.max(0, Number(it.fat_g) || 0),
          fiber_g: Math.max(0, Number(it.fiber_g) || 0),
          sort_order: idx,
        };
      });

      const agg = aggregateRecipeMacros(normalizedItems);
      const portions = Math.max(1, Math.min(50, Math.round(Number(body.portions) || 1)));
      const perPortionGrams = roundTo(agg.total_grams / portions, 1);
      const servings: FoodServing[] =
        portions > 1
          ? [
              { label: t('1 porsiyon (1/{n} tarif)', { n: portions }), grams: perPortionGrams },
              { label: t('Tüm tarif ({n} porsiyon)', { n: portions }), grams: agg.total_grams },
            ]
          : [{ label: t('1 porsiyon (Tüm tarif)'), grams: agg.total_grams }];

      const now = new Date().toISOString();
      const recipeId = explicitId || (typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `recipe_${safeUuid()}`);
      const existingIdx = state.foods.findIndex((f) => f.id === recipeId);
      const food: FoodItem = {
        id: recipeId,
        name,
        brand: null,
        barcode: null,
        category: (String(body.category || 'meal') as FoodCategory) || 'meal',
        source: 'recipe',
        base_unit: 'g',
        calories_per_100: agg.calories_per_100,
        protein_per_100: agg.protein_per_100,
        carbs_per_100: agg.carbs_per_100,
        fat_per_100: agg.fat_per_100,
        fiber_per_100: agg.fiber_per_100,
        servings,
        is_archived: false,
        created_at: existingIdx >= 0 ? state.foods[existingIdx].created_at : now,
        updated_at: now,
      };
      if (existingIdx >= 0) state.foods[existingIdx] = food;
      else state.foods.push(food);

      state.recipeItems = state.recipeItems.filter((x) => x.recipe_food_id !== recipeId);
      const withRecipeId = normalizedItems.map((it) => ({ ...it, recipe_food_id: recipeId }));
      state.recipeItems.push(...withRecipeId);
      return { ...food, items: withRecipeId };
    };

    if (pathname === '/api/foods') {
      if (method === 'GET') {
        const barcode = sp.get('barcode');
        if (barcode) {
          const found = state.foods.find((f) => f.barcode === barcode.trim() && !f.is_archived) || null;
          return jsonResponse({ food: found, foods: found ? [found] : [] });
        }
        if (sp.get('frequent') === '1') {
          const profileId = resolveProfile(state, sp.get('profileId'));
          const limit = Number(sp.get('limit')) || 30;
          const mealTypeParam = sp.get('mealType');
          const mealTypeFilter =
            mealTypeParam === 'breakfast' ||
            mealTypeParam === 'lunch' ||
            mealTypeParam === 'dinner' ||
            mealTypeParam === 'snack'
              ? mealTypeParam
              : null;
          const statsMap = new Map<
            string,
            {
              count: number;
              lastAt: string;
              lastLabel: string | null;
              lastQty: number | null;
              lastGrams: number | null;
            }
          >();
          for (const l of state.nutritionLogs) {
            if (l.profile_id !== profileId || !l.food_id) continue;
            if (mealTypeFilter && l.meal_type !== mealTypeFilter) continue;
            const prev = statsMap.get(l.food_id);
            if (!prev) {
              statsMap.set(l.food_id, {
                count: 1,
                lastAt: l.logged_at,
                lastLabel: l.serving_label,
                lastQty: l.serving_qty,
                lastGrams: l.grams,
              });
            } else {
              prev.count++;
              if (l.logged_at >= prev.lastAt) {
                prev.lastAt = l.logged_at;
                prev.lastLabel = l.serving_label;
                prev.lastQty = l.serving_qty;
                prev.lastGrams = l.grams;
              }
            }
          }
          const frequentFoods: FoodItem[] = [];
          for (const [fid, st] of statsMap.entries()) {
            const f = state.foods.find((x) => x.id === fid && !x.is_archived);
            if (f) {
              frequentFoods.push({
                ...f,
                use_count: st.count,
                last_serving_label: st.lastLabel,
                last_serving_qty: st.lastQty,
                last_grams: st.lastGrams,
              });
            }
          }
          frequentFoods.sort((a, b) => (b.use_count ?? 0) - (a.use_count ?? 0));
          return jsonResponse({ foods: frequentFoods.slice(0, limit) });
        }

        const includeArchived = sp.get('includeArchived') === '1';
        const category = sp.get('category') || '';
        const source = sp.get('source') || '';
        const needle = foldSearch((sp.get('q') || '').trim());
        const limit = Number(sp.get('limit')) || 150;

        let list = state.foods.filter((f) => includeArchived || !f.is_archived);
        if (category && category !== 'all') list = list.filter((f) => f.category === category);
        if (source && source !== 'all') list = list.filter((f) => f.source === source);

        const rank = (s: string) => (s === 'recipe' ? 0 : s === 'custom' ? 1 : s === 'openfoodfacts' ? 2 : 3);
        list.sort((a, b) => {
          const rDiff = rank(a.source) - rank(b.source);
          if (rDiff !== 0) return rDiff;
          return a.name.localeCompare(b.name, localeTag());
        });

        if (needle) {
          const tokens = needle.split(/\s+/).filter(Boolean);
          list = list
            .filter((item) => {
              const hay = foldSearch(`${item.name} ${item.brand ?? ''} ${item.barcode ?? ''}`);
              return tokens.every((t) => hay.includes(t));
            })
            .sort((a, b) => {
              const aStarts = foldSearch(a.name).startsWith(needle) ? 0 : 1;
              const bStarts = foldSearch(b.name).startsWith(needle) ? 0 : 1;
              if (aStarts !== bStarts) return aStarts - bStarts;
              return a.name.localeCompare(b.name, localeTag());
            });
        }
        return jsonResponse({ foods: list.slice(0, limit) });
      }
      if (method === 'POST') {
        const body = await parseJsonBody(init);
        if (body.source === 'recipe' || Array.isArray(body.items)) {
          const recipe = saveRecipe(body);
          await persistState(state);
          return jsonResponse({ food: recipe }, 201);
        }
        const name = String(body.name || '').trim();
        if (!name) return jsonResponse({ error: t('Besin adı zorunludur.') }, 400);
        const now = new Date().toISOString();
        const food: FoodItem = {
          id: `custom_${safeUuid()}`,
          name,
          brand: typeof body.brand === 'string' && body.brand.trim() ? body.brand.trim() : null,
          barcode: typeof body.barcode === 'string' && body.barcode.trim() ? body.barcode.trim() : null,
          category: (String(body.category || 'other') as FoodCategory) || 'other',
          source: 'custom',
          base_unit: body.base_unit === 'ml' ? 'ml' : 'g',
          calories_per_100: Math.max(0, Number(body.calories_per_100) || 0),
          protein_per_100: Math.max(0, Number(body.protein_per_100) || 0),
          carbs_per_100: Math.max(0, Number(body.carbs_per_100) || 0),
          fat_per_100: Math.max(0, Number(body.fat_per_100) || 0),
          fiber_per_100: Math.max(0, Number(body.fiber_per_100) || 0),
          servings: normalizeServings(body.servings),
          is_archived: false,
          created_at: now,
          updated_at: now,
        };
        state.foods.push(food);
        await persistState(state);
        return jsonResponse({ food }, 201);
      }
    }

    const foodMatch = /^\/api\/foods\/([^/]+)$/.exec(pathname);
    if (foodMatch) {
      const id = decodeURIComponent(foodMatch[1]);
      const idx = state.foods.findIndex((f) => f.id === id);
      if (method === 'GET') {
        if (idx === -1) return jsonResponse({ error: t('Besin bulunamadı.') }, 404);
        const items = state.recipeItems
          .filter((it) => it.recipe_food_id === id)
          .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
        return jsonResponse({ food: { ...state.foods[idx], items } });
      }
      if (method === 'PATCH') {
        const body = await parseJsonBody(init);
        if (Array.isArray(body.items)) {
          const recipe = saveRecipe(body, id);
          await persistState(state);
          return jsonResponse({ food: recipe });
        }
        if (idx === -1) return jsonResponse({ error: t('Besin bulunamadı.') }, 404);
        const cur = state.foods[idx];
        const updated: FoodItem = {
          ...cur,
          name: body.name !== undefined ? String(body.name).trim() || cur.name : cur.name,
          brand: body.brand !== undefined ? (typeof body.brand === 'string' && body.brand.trim() ? body.brand.trim() : null) : cur.brand,
          barcode: body.barcode !== undefined ? (typeof body.barcode === 'string' && body.barcode.trim() ? body.barcode.trim() : null) : cur.barcode,
          category: (typeof body.category === 'string' ? body.category : cur.category) as FoodCategory,
          base_unit: body.base_unit === 'ml' || body.base_unit === 'g' ? body.base_unit : cur.base_unit,
          calories_per_100: body.calories_per_100 !== undefined ? Math.max(0, Number(body.calories_per_100) || 0) : cur.calories_per_100,
          protein_per_100: body.protein_per_100 !== undefined ? Math.max(0, Number(body.protein_per_100) || 0) : cur.protein_per_100,
          carbs_per_100: body.carbs_per_100 !== undefined ? Math.max(0, Number(body.carbs_per_100) || 0) : cur.carbs_per_100,
          fat_per_100: body.fat_per_100 !== undefined ? Math.max(0, Number(body.fat_per_100) || 0) : cur.fat_per_100,
          fiber_per_100: body.fiber_per_100 !== undefined ? Math.max(0, Number(body.fiber_per_100) || 0) : cur.fiber_per_100,
          servings: body.servings !== undefined ? normalizeServings(body.servings) : cur.servings,
          is_archived: typeof body.is_archived === 'boolean' ? body.is_archived : cur.is_archived,
          updated_at: new Date().toISOString(),
        };
        state.foods[idx] = updated;
        await persistState(state);
        return jsonResponse({ food: updated });
      }
      if (method === 'DELETE') {
        if (idx === -1) return jsonResponse({ error: t('Besin bulunamadı.') }, 404);
        const cur = state.foods[idx];
        const hasRefs =
          state.nutritionLogs.some((l) => l.food_id === id) ||
          state.recipeItems.some((r) => r.ingredient_food_id === id);
        if (cur.source === 'seed' || hasRefs) {
          cur.is_archived = true;
          cur.updated_at = new Date().toISOString();
          await persistState(state);
          return jsonResponse({ ok: true, action: 'archived' });
        }
        state.foods.splice(idx, 1);
        state.recipeItems = state.recipeItems.filter((x) => x.recipe_food_id !== id);
        await persistState(state);
        return jsonResponse({ ok: true, action: 'deleted' });
      }
    }

    // ---- Nutrition Logs, Copy & Summary ----
    if (pathname === '/api/nutrition/logs') {
      if (method === 'GET') {
        const profileId = resolveProfile(state, sp.get('profileId'));
        const dateKey = sp.get('date') || getLocalDateKey();
        return jsonResponse(getDailyNutritionData(state, profileId, dateKey));
      }
      if (method === 'POST') {
        const body = await parseJsonBody(init);
        const profileId = resolveProfile(state, typeof body.profile_id === 'string' ? body.profile_id : undefined);
        const dateKey =
          typeof body.date_key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date_key.trim())
            ? body.date_key.trim()
            : getLocalDateKey();
        const mealRaw = String(body.meal_type || 'breakfast');
        const mealType: MealType =
          mealRaw === 'breakfast' || mealRaw === 'lunch' || mealRaw === 'dinner' || mealRaw === 'snack'
            ? mealRaw
            : 'breakfast';

        let foodId = typeof body.food_id === 'string' && body.food_id.trim() ? body.food_id.trim() : null;
        let foodName = typeof body.food_name === 'string' ? body.food_name.trim() : '';
        let brand = typeof body.brand === 'string' && body.brand.trim() ? body.brand.trim() : null;
        let servingLabel = typeof body.serving_label === 'string' && body.serving_label.trim() ? body.serving_label.trim() : '100 g';
        const servingQty = Number(body.serving_qty) > 0 ? roundTo(Number(body.serving_qty), 2) : 1;
        let grams = Number(body.grams) > 0 ? roundTo(Number(body.grams), 1) : 100;
        let calories = Math.max(0, Number(body.calories) || 0);
        let protein = Math.max(0, Number(body.protein_g) || 0);
        let carbs = Math.max(0, Number(body.carbs_g) || 0);
        let fat = Math.max(0, Number(body.fat_g) || 0);
        let fiber = Math.max(0, Number(body.fiber_g) || 0);

        if (foodId) {
          const food = state.foods.find((f) => f.id === foodId);
          if (!food) return jsonResponse({ error: t('Seçilen besin bulunamadı.') }, 400);
          foodName = foodName || food.name;
          brand = brand ?? food.brand;
          if (body.grams && Number(body.grams) > 0) {
            grams = roundTo(Number(body.grams), 1);
          } else if (typeof body.serving_label === 'string') {
            const matched = food.servings.find(
              (s) => foldSearch(s.label) === foldSearch(body.serving_label!.toString().trim())
            );
            if (matched) grams = roundTo(matched.grams * servingQty, 1);
          }
          if (body.calories === undefined) {
            const calc = calculateFoodMacros(food, grams);
            calories = calc.calories;
            protein = calc.protein_g;
            carbs = calc.carbs_g;
            fat = calc.fat_g;
            fiber = calc.fiber_g;
          }
        } else {
          foodId = null;
          if (!foodName) foodName = t('Hızlı Kalori Girişi');
          if (!body.serving_label) servingLabel = '1 porsiyon';
        }

        const entry: NutritionLogEntry = {
          id: allocIntId(state),
          profile_id: profileId,
          date_key: dateKey,
          meal_type: mealType,
          food_id: foodId,
          food_name: foodName,
          brand,
          serving_label: servingLabel,
          serving_qty: servingQty,
          grams,
          calories: Math.round(calories * 10) / 10,
          protein_g: roundTo(protein, 1),
          carbs_g: roundTo(carbs, 1),
          fat_g: roundTo(fat, 1),
          fiber_g: roundTo(fiber, 1),
          notes: typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim() : null,
          logged_at: new Date().toISOString(),
        };
        state.nutritionLogs.push(entry);
        await persistState(state);
        return jsonResponse({ entry }, 201);
      }
    }

    const nutLogMatch = /^\/api\/nutrition\/logs\/(\d+)$/.exec(pathname);
    if (nutLogMatch) {
      const id = Number(nutLogMatch[1]);
      if (method === 'PATCH') {
        const body = await parseJsonBody(init);
        const profileId = typeof body.profile_id === 'string' ? body.profile_id.trim() : undefined;
        const idx = state.nutritionLogs.findIndex(
          (l) => l.id === id && (!profileId || l.profile_id === profileId)
        );
        if (idx === -1) return jsonResponse({ error: t('Kayıt bulunamadı.') }, 404);
        const cur = state.nutritionLogs[idx];
        const nextGrams = body.grams !== undefined && Number(body.grams) > 0 ? roundTo(Number(body.grams), 1) : cur.grams;
        let calories = body.calories !== undefined ? Math.max(0, Number(body.calories)) : cur.calories;
        let protein = body.protein_g !== undefined ? Math.max(0, Number(body.protein_g)) : cur.protein_g;
        let carbs = body.carbs_g !== undefined ? Math.max(0, Number(body.carbs_g)) : cur.carbs_g;
        let fat = body.fat_g !== undefined ? Math.max(0, Number(body.fat_g)) : cur.fat_g;
        let fiber = body.fiber_g !== undefined ? Math.max(0, Number(body.fiber_g)) : cur.fiber_g;

        if (body.grams !== undefined && body.calories === undefined && cur.grams > 0) {
          const food = cur.food_id ? state.foods.find((f) => f.id === cur.food_id) : null;
          if (food) {
            const calc = calculateFoodMacros(food, nextGrams);
            calories = calc.calories;
            protein = calc.protein_g;
            carbs = calc.carbs_g;
            fat = calc.fat_g;
            fiber = calc.fiber_g;
          } else {
            const scale = nextGrams / cur.grams;
            calories = Math.round(cur.calories * scale);
            protein = roundTo(cur.protein_g * scale, 1);
            carbs = roundTo(cur.carbs_g * scale, 1);
            fat = roundTo(cur.fat_g * scale, 1);
            fiber = roundTo(cur.fiber_g * scale, 1);
          }
        }

        const updated: NutritionLogEntry = {
          ...cur,
          meal_type: (body.meal_type as MealType) || cur.meal_type,
          serving_label:
            body.serving_label !== undefined ? String(body.serving_label).trim() || cur.serving_label : cur.serving_label,
          serving_qty:
            body.serving_qty !== undefined && Number(body.serving_qty) > 0
              ? roundTo(Number(body.serving_qty), 2)
              : cur.serving_qty,
          grams: nextGrams,
          calories: Math.round(calories * 10) / 10,
          protein_g: roundTo(protein, 1),
          carbs_g: roundTo(carbs, 1),
          fat_g: roundTo(fat, 1),
          fiber_g: roundTo(fiber, 1),
          notes: body.notes !== undefined ? (typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim() : null) : cur.notes,
        };
        state.nutritionLogs[idx] = updated;
        await persistState(state);
        return jsonResponse({ entry: updated });
      }
      if (method === 'DELETE') {
        const profileId = sp.get('profileId')?.trim();
        const before = state.nutritionLogs.length;
        state.nutritionLogs = state.nutritionLogs.filter(
          (l) => !(l.id === id && (!profileId || l.profile_id === profileId))
        );
        if (state.nutritionLogs.length === before) return jsonResponse({ error: t('Kayıt bulunamadı.') }, 404);
        await persistState(state);
        return jsonResponse({ ok: true });
      }
    }

    if (pathname === '/api/nutrition/copy' && method === 'POST') {
      const body = await parseJsonBody(init);
      const profileId = resolveProfile(state, typeof body.profile_id === 'string' ? body.profile_id : undefined);
      const fromDate = String(body.from_date || '').trim();
      const toDate = String(body.to_date || '').trim();
      const mealType = typeof body.meal_type === 'string' ? (body.meal_type as MealType) : undefined;
      const sourceLogs = state.nutritionLogs.filter(
        (l) => l.profile_id === profileId && l.date_key === fromDate && (!mealType || l.meal_type === mealType)
      );
      const now = new Date().toISOString();
      for (const l of sourceLogs) {
        state.nutritionLogs.push({
          ...l,
          id: allocIntId(state),
          date_key: toDate,
          logged_at: now,
        });
      }
      await persistState(state);
      return jsonResponse({ copied: sourceLogs.length });
    }

    if (pathname === '/api/nutrition/report' && method === 'GET') {
      const selectedDate = sp.get('date') || getLocalDateKey();
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(selectedDate) ||
        getLocalDateKey(parseLocalDateKey(selectedDate)) !== selectedDate
      ) {
        return jsonResponse({ error: t('Geçersiz rapor tarihi.') }, 400);
      }
      const profileId = resolveProfile(state, sp.get('profileId'));
      const weekStart = getMondayKey(selectedDate);
      const weekEnd = shiftDateKey(weekStart, 6);
      const profile = state.profiles.find((item) => item.id === profileId);
      const goals = normalizeNutritionGoals(profile?.nutrition_goals ?? DEFAULT_NUTRITION_GOALS);
      const manualBurnByDate = new Map<string, number>();
      for (const b of state.calorieBurnLogs) {
        if (b.profile_id !== profileId || b.date_key < weekStart || b.date_key > weekEnd) continue;
        manualBurnByDate.set(b.date_key, (manualBurnByDate.get(b.date_key) ?? 0) + b.calories);
      }
      const workoutBurnByDate = new Map<string, number>();
      for (const w of state.workouts) {
        if (w.profile_id !== profileId || w.calories_burned === null || w.calories_burned === undefined) {
          continue;
        }
        const localKey = getLocalDateKey(new Date(w.start_time));
        if (localKey < weekStart || localKey > weekEnd) continue;
        workoutBurnByDate.set(
          localKey,
          (workoutBurnByDate.get(localKey) ?? 0) + Math.round(Number(w.calories_burned))
        );
      }
      const calibrationEndDate = shiftDateKey(weekStart, -1);
      const calibrationBmr = getBmrForDate(
        state,
        profileId,
        calibrationEndDate,
        goals
      ).bmr;
      const movementEstimate = getMovementCalorieEstimate(
        state,
        profileId,
        calibrationEndDate,
        goals,
        calibrationBmr
      );
      const days = Array.from({ length: 7 }, (_, index) => {
        const dateKey = shiftDateKey(weekStart, index);
        const entries = state.nutritionLogs.filter(
          (entry) => entry.profile_id === profileId && entry.date_key === dateKey
        );
        const hasLogs = entries.length > 0;
        const calories = Math.round(entries.reduce((sum, entry) => sum + entry.calories, 0));
        const workoutCalories = workoutBurnByDate.get(dateKey) ?? 0;
        const manualBurnCalories = Math.round(manualBurnByDate.get(dateKey) ?? 0);
        const bmrCalories = getBmrForDate(state, profileId, dateKey, goals).bmr;
        const burnedCalories =
          bmrCalories + movementEstimate.calories + workoutCalories + manualBurnCalories;
        return {
          date_key: dateKey,
          has_logs: hasLogs,
          calories,
          protein_g: roundTo(entries.reduce((sum, entry) => sum + entry.protein_g, 0)),
          carbs_g: roundTo(entries.reduce((sum, entry) => sum + entry.carbs_g, 0)),
          fat_g: roundTo(entries.reduce((sum, entry) => sum + entry.fat_g, 0)),
          bmr_calories: bmrCalories,
          movement_calories: movementEstimate.calories,
          workout_calories: workoutCalories,
          manual_burn_calories: manualBurnCalories,
          burned_calories: burnedCalories,
          net_calories: hasLogs ? calories - burnedCalories : null,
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
      return jsonResponse({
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
        estimated_weight_change_kg:
          totalDeficit === null ? null : roundTo(totalDeficit / KCAL_PER_KG, 2),
        calorie_estimate_source: movementEstimate.source,
        goals,
      });
    }

    if (pathname === '/api/nutrition/summary' && method === 'GET') {
      const profileId = resolveProfile(state, sp.get('profileId'));
      const weeks = Number(sp.get('weeks')) || 4;
      const months = Number(sp.get('months')) || 12;
      return jsonResponse({
        weeks: computeNutritionCorrelation(state, profileId, weeks),
        months: computeNutritionMonthlyCorrelation(state, profileId, months),
      });
    }

    // ---- Hydration ----
    if (pathname === '/api/hydration') {
      if (method === 'GET') {
        const profileId = resolveProfile(state, sp.get('profileId'));
        const dateKey = sp.get('date') || getLocalDateKey();
        const entries = state.hydrationLogs
          .filter((h) => h.profile_id === profileId && h.date_key === dateKey)
          .sort((a, b) => b.logged_at.localeCompare(a.logged_at) || b.id - a.id);
        return jsonResponse({
          total_ml: entries.reduce((sum, e) => sum + e.amount_ml, 0),
          entries,
        });
      }
      if (method === 'POST') {
        const body = await parseJsonBody(init);
        const profileId = resolveProfile(state, typeof body.profile_id === 'string' ? body.profile_id : undefined);
        const dateKey =
          typeof body.date_key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date_key.trim())
            ? body.date_key.trim()
            : getLocalDateKey();
        const amountMl = Math.round(Number(body.amount_ml));
        if (!Number.isFinite(amountMl) || amountMl <= 0 || amountMl > 5000) {
          return jsonResponse({ error: t('Geçerli bir su miktarı girin (1-5000 ml).') }, 400);
        }
        const entry: HydrationLogEntry = {
          id: allocIntId(state),
          profile_id: profileId,
          date_key: dateKey,
          amount_ml: amountMl,
          logged_at: new Date().toISOString(),
        };
        state.hydrationLogs.push(entry);
        await persistState(state);
        return jsonResponse({ entry }, 201);
      }
    }

    const hydMatch = /^\/api\/hydration\/(\d+)$/.exec(pathname);
    if (hydMatch && method === 'DELETE') {
      const id = Number(hydMatch[1]);
      const profileId = sp.get('profileId')?.trim();
      const before = state.hydrationLogs.length;
      state.hydrationLogs = state.hydrationLogs.filter(
        (h) => !(h.id === id && (!profileId || h.profile_id === profileId))
      );
      if (state.hydrationLogs.length === before) return jsonResponse({ error: t('Kayıt bulunamadı.') }, 404);
      await persistState(state);
      return jsonResponse({ ok: true });
    }

    // ---- Manual Calorie Burns ----
    if (pathname === '/api/calorie-burns') {
      if (method === 'GET') {
        const profileId = resolveProfile(state, sp.get('profileId'));
        const dateKey = sp.get('date') || getLocalDateKey();
        const entries = state.calorieBurnLogs
          .filter((b) => b.profile_id === profileId && b.date_key === dateKey)
          .sort((a, b) => b.logged_at.localeCompare(a.logged_at) || b.id - a.id);
        return jsonResponse({
          total_calories: entries.reduce((sum, e) => sum + e.calories, 0),
          entries,
        });
      }
      if (method === 'POST') {
        const body = await parseJsonBody(init);
        const profileId = resolveProfile(state, typeof body.profile_id === 'string' ? body.profile_id : undefined);
        const dateKey =
          typeof body.date_key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date_key.trim())
            ? body.date_key.trim()
            : getLocalDateKey();
        const title = String(body.title || '').trim().slice(0, 120);
        if (!title) {
          return jsonResponse({ error: t('Aktivite adı zorunludur.') }, 400);
        }
        const calories = Math.round(Number(body.calories));
        if (!Number.isFinite(calories) || calories < 1 || calories > 10000) {
          return jsonResponse({ error: t('Geçerli bir kalori değeri girin (1-10000 kcal).') }, 400);
        }
        const durRaw =
          body.duration_minutes !== null &&
          body.duration_minutes !== undefined &&
          body.duration_minutes !== '' &&
          Number.isFinite(Number(body.duration_minutes))
            ? Math.round(Number(body.duration_minutes))
            : null;
        const durationMinutes = durRaw !== null && durRaw >= 1 && durRaw <= 1440 ? durRaw : null;
        const entry: CalorieBurnLogEntry = {
          id: allocIntId(state),
          profile_id: profileId,
          date_key: dateKey,
          title,
          calories,
          duration_minutes: durationMinutes,
          notes: typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim() : null,
          logged_at: new Date().toISOString(),
        };
        state.calorieBurnLogs.push(entry);
        await persistState(state);
        return jsonResponse({ entry }, 201);
      }
    }

    const burnMatch = /^\/api\/calorie-burns\/(\d+)$/.exec(pathname);
    if (burnMatch && method === 'DELETE') {
      const id = Number(burnMatch[1]);
      const profileId = sp.get('profileId')?.trim();
      const before = state.calorieBurnLogs.length;
      state.calorieBurnLogs = state.calorieBurnLogs.filter(
        (b) => !(b.id === id && (!profileId || b.profile_id === profileId))
      );
      if (state.calorieBurnLogs.length === before) {
        return jsonResponse({ error: t('Aktivite kaydı bulunamadı.') }, 404);
      }
      await persistState(state);
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: t('Tarayıcı modunda desteklenmeyen uç nokta: {method} {path}', { method, path: pathname }) }, 404);
  } catch (err) {
    const status = err instanceof ValidationError ? err.status : 500;
    return jsonResponse({ error: (err as Error).message || t('Beklenmeyen hata') }, status);
  }
}
