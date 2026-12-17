import { t } from './i18n';
import { calculateFoodMacros, getLocalDateKey, shiftDateKey } from './nutrition';
import {
  DEFAULT_BAR_INVENTORY,
  DEFAULT_PLATE_INVENTORY,
  DEFAULT_STATION_PRESETS,
} from './plates';
import { SEED_EXERCISES } from './seed-exercises';
import { SEED_FOODS } from './seed-foods';
import type {
  BodyMeasurement,
  CalorieBurnLogEntry,
  ExerciseTemplate,
  FoodItem,
  Gym,
  HydrationLogEntry,
  NutritionLogEntry,
  Profile,
  RecipeIngredientItem,
  Routine,
  Workout,
} from './types';

export interface BrowserDbState {
  version: number;
  isDemoData: boolean;
  nextIntId: number;
  profiles: Profile[];
  gyms: Gym[];
  exercises: ExerciseTemplate[];
  routines: Routine[];
  workouts: Workout[];
  foods: FoodItem[];
  recipeItems: RecipeIngredientItem[];
  measurements: BodyMeasurement[];
  nutritionLogs: NutritionLogEntry[];
  hydrationLogs: HydrationLogEntry[];
  calorieBurnLogs: CalorieBurnLogEntry[];
  routineVersions: BrowserRoutineVersion[];
}

export interface BrowserRoutineVersion {
  id: number;
  routine_id: string;
  version_number: number;
  title: string;
  exercise_count: number;
  snapshot_json: string;
  created_at: string;
}

export function buildSeedExerciseTemplates(nowIso: string): ExerciseTemplate[] {
  return SEED_EXERCISES.map((ex) => ({
    id: ex.id,
    title: ex.title,
    type: ex.type,
    primary_muscle_group: ex.primary_muscle_group,
    secondary_muscle_groups: [...ex.secondary_muscle_groups],
    equipment: ex.equipment,
    is_custom: false,
    is_archived: false,
    thumbnail_url: null,
    video_url: null,
    description: null,
    instructions: [...ex.instructions],
    created_at: nowIso,
  }));
}

export function buildSeedFoodItems(nowIso: string): FoodItem[] {
  return SEED_FOODS.map((f) => ({
    id: f.id,
    name: f.name,
    brand: f.brand ?? null,
    barcode: null,
    category: f.category,
    source: 'seed',
    base_unit: f.base_unit ?? 'g',
    calories_per_100: f.calories_per_100,
    protein_per_100: f.protein_per_100,
    carbs_per_100: f.carbs_per_100,
    fat_per_100: f.fat_per_100,
    fiber_per_100: f.fiber_per_100,
    servings: f.servings.map((s) => ({ ...s })),
    is_archived: false,
    created_at: nowIso,
    updated_at: nowIso,
  }));
}

function makeDefaultProfile(nowIso: string, demo: boolean): Profile {
  return {
    id: 'sporcu-1',
    name: demo ? 'Örnek Sporcu' : 'Sporcu',
    avatar_color: '#0ea5e9',
    theme: 'light',
    active_gym_id: 'home',
    fixed_dumbbells: false,
    plate_inventory: DEFAULT_PLATE_INVENTORY.map((p) => ({ ...p })),
    bar_inventory: DEFAULT_BAR_INVENTORY.map((b) => ({ ...b })),
    station_presets: DEFAULT_STATION_PRESETS.map((s) => ({
      ...s,
      plates_per_side: [...s.plates_per_side],
    })),
    nutrition_goals: {
      calorie_target: 2350,
      protein_g: 165,
      carbs_g: 245,
      fat_g: 72,
      water_ml: 3000,
      target_weight_kg: demo ? 76.0 : null,
      height_cm: 178,
      birth_year: 1996,
      sex: 'male',
      activity_level: 'moderate',
      daily_movement_level: 'mostly_sitting',
      goal_mode: demo ? 'cut' : 'maintain',
    },
    created_at: nowIso,
  };
}

function makeDefaultGym(nowIso: string, source?: Profile): Gym {
  return {
    id: 'home',
    name: 'Ev Salonu',
    plate_inventory: (source?.plate_inventory || DEFAULT_PLATE_INVENTORY).map((p) => ({ ...p })),
    bar_inventory: (source?.bar_inventory || DEFAULT_BAR_INVENTORY).map((b) => ({ ...b })),
    station_presets: (source?.station_presets || DEFAULT_STATION_PRESETS).map((s) => ({
      ...s,
      plates_per_side: [...s.plates_per_side],
    })),
    fixed_dumbbells: source?.fixed_dumbbells ?? false,
    created_at: nowIso,
  };
}

export function createCleanBrowserState(): BrowserDbState {
  const nowIso = new Date().toISOString();
  return {
    version: 1,
    isDemoData: false,
    nextIntId: 1,
    profiles: [makeDefaultProfile(nowIso, false)],
    gyms: [makeDefaultGym(nowIso)],
    exercises: buildSeedExerciseTemplates(nowIso),
    routines: [],
    workouts: [],
    foods: buildSeedFoodItems(nowIso),
    recipeItems: [],
    measurements: [],
    nutritionLogs: [],
    hydrationLogs: [],
    calorieBurnLogs: [],
    routineVersions: [],
  };
}

function isoDaysAgo(daysAgo: number, hour = 18, minute = 30): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function createDemoBrowserState(): BrowserDbState {
  const nowIso = new Date().toISOString();
  const profile = makeDefaultProfile(nowIso, true);
  const exercises = buildSeedExerciseTemplates(nowIso);
  const foods = buildSeedFoodItems(nowIso);

  const exMap = new Map(exercises.map((e) => [e.id, e]));
  const foodMap = new Map(foods.map((f) => [f.id, f]));

  let nextId = 1;
  const alloc = () => nextId++;

  const makeRoutineEx = (
    exId: string,
    sortOrder: number,
    restSeconds: number,
    notes: string | null,
    sets: Array<{
      weight_kg: number | null;
      reps?: number | null;
      rep_range_start?: number | null;
      rep_range_end?: number | null;
      type?: 'normal' | 'warmup';
    }>
  ) => {
    const tpl = exMap.get(exId);
    return {
      id: alloc(),
      exercise_template_id: exId,
      sort_order: sortOrder,
      notes,
      rest_seconds: restSeconds,
      superset_id: null,
      title: tpl?.title || exId,
      type: tpl?.type || 'weight_reps',
      primary_muscle_group: tpl?.primary_muscle_group || 'other',
      secondary_muscle_groups: tpl?.secondary_muscle_groups || [],
      equipment: tpl?.equipment || 'other',
      thumbnail_url: null,
      video_url: null,
      sets: sets.map((s, idx) => ({
        id: alloc(),
        sort_order: idx,
        type: s.type || 'normal',
        weight_kg: s.weight_kg,
        reps: s.reps ?? null,
        rep_range_start: s.rep_range_start ?? null,
        rep_range_end: s.rep_range_end ?? null,
        duration_seconds: null,
        distance_meters: null,
        custom_metric: null,
      })),
    };
  };

  const routines: Routine[] = [
    {
      id: 'demo-routine-push',
      profile_id: profile.id,
      title: t('İtiş (Göğüs · Omuz · Triceps)'),
      notes: t('Kontrollü eksantrik tempo, 90-120 sn dinlenme.'),
      sort_order: 0,
      weekdays: [1],
      created_at: isoDaysAgo(16, 10, 0),
      updated_at: isoDaysAgo(5, 19, 30),
      exercises: [
        makeRoutineEx('ex_bench_press_barbell', 0, 120, t('Sabit 60 kg Barbell istasyonu hazır.'), [
          { weight_kg: 60, rep_range_start: 8, rep_range_end: 10 },
          { weight_kg: 60, rep_range_start: 8, rep_range_end: 10 },
          { weight_kg: 60, rep_range_start: 8, rep_range_end: 10 },
        ]),
        makeRoutineEx('ex_incline_bench_press_barbell', 1, 90, t('30° eğimli sehpada kontrollü iniş.'), [
          { weight_kg: 50, rep_range_start: 8, rep_range_end: 12 },
          { weight_kg: 50, rep_range_start: 8, rep_range_end: 12 },
          { weight_kg: 50, rep_range_start: 8, rep_range_end: 12 },
        ]),
        makeRoutineEx('ex_shoulder_press_dumbbell', 2, 90, t('Sırt destekli dik pozisyon.'), [
          { weight_kg: 17, rep_range_start: 8, rep_range_end: 12 },
          { weight_kg: 17, rep_range_start: 8, rep_range_end: 12 },
          { weight_kg: 17, rep_range_start: 8, rep_range_end: 12 },
        ]),
        makeRoutineEx('ex_lateral_raise_dumbbell', 3, 60, t('Dirsekler hafif bükülü, savurmadan.'), [
          { weight_kg: 7, rep_range_start: 12, rep_range_end: 15 },
          { weight_kg: 7, rep_range_start: 12, rep_range_end: 15 },
          { weight_kg: 7, rep_range_start: 12, rep_range_end: 15 },
        ]),
        makeRoutineEx('ex_skullcrusher_barbell', 4, 75, t('Sabit 25 kg Z-Bar istasyonu.'), [
          { weight_kg: 25, rep_range_start: 10, rep_range_end: 12 },
          { weight_kg: 25, rep_range_start: 10, rep_range_end: 12 },
          { weight_kg: 25, rep_range_start: 10, rep_range_end: 12 },
        ]),
      ],
    },
    {
      id: 'demo-routine-pull',
      profile_id: profile.id,
      title: t('Çekiş (Sırt · Arka Omuz · Biceps)'),
      notes: t('Kürek kemiklerini sıkarak tam kasılma.'),
      sort_order: 1,
      weekdays: [3],
      created_at: isoDaysAgo(16, 10, 5),
      updated_at: isoDaysAgo(3, 19, 30),
      exercises: [
        makeRoutineEx('ex_bent_over_row_barbell', 0, 120, t('Sabit 60 kg Barbell, gövde sabit.'), [
          { weight_kg: 60, rep_range_start: 8, rep_range_end: 10 },
          { weight_kg: 60, rep_range_start: 8, rep_range_end: 10 },
          { weight_kg: 60, rep_range_start: 8, rep_range_end: 10 },
        ]),
        makeRoutineEx('ex_lat_pulldown_cable', 1, 90, t('Göğse doğru kontrollü çekiş.'), [
          { weight_kg: 55, rep_range_start: 10, rep_range_end: 12 },
          { weight_kg: 55, rep_range_start: 10, rep_range_end: 12 },
          { weight_kg: 55, rep_range_start: 10, rep_range_end: 12 },
        ]),
        makeRoutineEx('ex_rear_delt_reverse_fly_dumbbell', 2, 60, t('Göğüs destekli eğimli sehpada.'), [
          { weight_kg: 7, rep_range_start: 12, rep_range_end: 15 },
          { weight_kg: 7, rep_range_start: 12, rep_range_end: 15 },
          { weight_kg: 7, rep_range_start: 12, rep_range_end: 15 },
        ]),
        makeRoutineEx('ex_bicep_curl_barbell', 3, 75, t('Sabit 25 kg Z-Bar, dirsekler sabit.'), [
          { weight_kg: 25, rep_range_start: 8, rep_range_end: 12 },
          { weight_kg: 25, rep_range_start: 8, rep_range_end: 12 },
          { weight_kg: 25, rep_range_start: 8, rep_range_end: 12 },
        ]),
        makeRoutineEx('ex_hammer_curl_dumbbell', 4, 60, t('Sabit 12 kg Dambıl çifti.'), [
          { weight_kg: 12, rep_range_start: 10, rep_range_end: 12 },
          { weight_kg: 12, rep_range_start: 10, rep_range_end: 12 },
          { weight_kg: 12, rep_range_start: 10, rep_range_end: 12 },
        ]),
      ],
    },
    {
      id: 'demo-routine-legs',
      profile_id: profile.id,
      title: t('Bacak & Core'),
      notes: t('Tam hareket açıklığı ve kontrollü nefes.'),
      sort_order: 2,
      weekdays: [5],
      created_at: isoDaysAgo(16, 10, 10),
      updated_at: isoDaysAgo(1, 19, 30),
      exercises: [
        makeRoutineEx('ex_squat_barbell', 0, 120, t('Sabit 60 kg + her yana 5 kg boşta.'), [
          { weight_kg: 70, rep_range_start: 6, rep_range_end: 8 },
          { weight_kg: 70, rep_range_start: 6, rep_range_end: 8 },
          { weight_kg: 70, rep_range_start: 6, rep_range_end: 8 },
        ]),
        makeRoutineEx('ex_romanian_deadlift_barbell', 1, 120, t('Kalçadan menteşe, hamstring gergin.'), [
          { weight_kg: 60, rep_range_start: 8, rep_range_end: 10 },
          { weight_kg: 60, rep_range_start: 8, rep_range_end: 10 },
          { weight_kg: 60, rep_range_start: 8, rep_range_end: 10 },
        ]),
        makeRoutineEx('ex_leg_extension_machine', 2, 75, t('Tepe noktada 1 sn sıkma.'), [
          { weight_kg: 30, rep_range_start: 12, rep_range_end: 15 },
          { weight_kg: 30, rep_range_start: 12, rep_range_end: 15 },
          { weight_kg: 30, rep_range_start: 12, rep_range_end: 15 },
        ]),
        makeRoutineEx('ex_standing_calf_raise_dumbbell', 3, 60, t('Altta tam esneme, üstte duraklama.'), [
          { weight_kg: 12, rep_range_start: 12, rep_range_end: 15 },
          { weight_kg: 12, rep_range_start: 12, rep_range_end: 15 },
          { weight_kg: 12, rep_range_start: 12, rep_range_end: 15 },
        ]),
        makeRoutineEx('ex_bicycle_crunch', 4, 45, t('Yavaş ve kontrollü rotasyon.'), [
          { weight_kg: null, reps: 20 },
          { weight_kg: null, reps: 20 },
          { weight_kg: null, reps: 20 },
        ]),
      ],
    },
  ];

  const makeWorkout = (
    id: string,
    routineId: string,
    title: string,
    daysAgo: number,
    durationMin: number,
    caloriesBurned: number | null,
    exList: Array<{ exId: string; sets: Array<{ weight_kg: number | null; reps: number }> }>
  ): Workout => {
    const start = isoDaysAgo(daysAgo, 18, 15);
    const endDate = new Date(new Date(start).getTime() + durationMin * 60000);
    const end = endDate.toISOString();
    return {
      id,
      profile_id: profile.id,
      routine_id: routineId,
      title,
      description: null,
      calories_burned: caloriesBurned,
      start_time: start,
      end_time: end,
      created_at: end,
      updated_at: end,
      exercises: exList.map((item, idx) => {
        const tpl = exMap.get(item.exId);
        return {
          id: alloc(),
          exercise_template_id: item.exId,
          title: tpl?.title || item.exId,
          sort_order: idx,
          notes: null,
          superset_id: null,
          type: tpl?.type || 'weight_reps',
          primary_muscle_group: tpl?.primary_muscle_group || 'other',
          secondary_muscle_groups: tpl?.secondary_muscle_groups || [],
          equipment: tpl?.equipment || 'other',
          thumbnail_url: null,
          video_url: null,
          sets: item.sets.map((s, sIdx) => ({
            id: alloc(),
            sort_order: sIdx,
            type: 'normal',
            weight_kg: s.weight_kg,
            reps: s.reps,
            duration_seconds: null,
            distance_meters: null,
            rpe: 8,
            custom_metric: null,
            completed: true,
          })),
        };
      }),
    };
  };

  // 6 completed workouts over the last 2 weeks (most recent first)
  const workouts: Workout[] = [
    makeWorkout('demo-w-6', 'demo-routine-legs', t('Bacak & Core'), 1, 52, 345, [
      { exId: 'ex_squat_barbell', sets: [{ weight_kg: 70, reps: 8 }, { weight_kg: 70, reps: 7 }, { weight_kg: 70, reps: 7 }] },
      { exId: 'ex_romanian_deadlift_barbell', sets: [{ weight_kg: 60, reps: 10 }, { weight_kg: 60, reps: 10 }, { weight_kg: 60, reps: 9 }] },
      { exId: 'ex_leg_extension_machine', sets: [{ weight_kg: 30, reps: 15 }, { weight_kg: 30, reps: 14 }, { weight_kg: 30, reps: 13 }] },
      { exId: 'ex_standing_calf_raise_dumbbell', sets: [{ weight_kg: 12, reps: 15 }, { weight_kg: 12, reps: 15 }, { weight_kg: 12, reps: 14 }] },
      { exId: 'ex_bicycle_crunch', sets: [{ weight_kg: null, reps: 20 }, { weight_kg: null, reps: 20 }, { weight_kg: null, reps: 20 }] },
    ]),
    makeWorkout('demo-w-5', 'demo-routine-pull', t('Çekiş (Sırt · Arka Omuz · Biceps)'), 3, 49, 315, [
      // All sets hit ceiling 10 reps at 60 kg -> triggers KİLO ARTIR (+5 kg -> 65 kg)
      { exId: 'ex_bent_over_row_barbell', sets: [{ weight_kg: 60, reps: 10 }, { weight_kg: 60, reps: 10 }, { weight_kg: 60, reps: 10 }] },
      { exId: 'ex_lat_pulldown_cable', sets: [{ weight_kg: 55, reps: 11 }, { weight_kg: 55, reps: 11 }, { weight_kg: 55, reps: 10 }] },
      { exId: 'ex_rear_delt_reverse_fly_dumbbell', sets: [{ weight_kg: 7, reps: 14 }, { weight_kg: 7, reps: 14 }, { weight_kg: 7, reps: 13 }] },
      { exId: 'ex_bicep_curl_barbell', sets: [{ weight_kg: 25, reps: 11 }, { weight_kg: 25, reps: 10 }, { weight_kg: 25, reps: 10 }] },
      // Weight increased to 14.5 kg -> triggers ARTIŞ
      { exId: 'ex_hammer_curl_dumbbell', sets: [{ weight_kg: 14.5, reps: 10 }, { weight_kg: 14.5, reps: 10 }, { weight_kg: 14.5, reps: 9 }] },
    ]),
    makeWorkout('demo-w-4', 'demo-routine-push', t('İtiş (Göğüs · Omuz · Triceps)'), 5, 51, 330, [
      // All sets hit ceiling 10 reps at 60 kg -> triggers KİLO ARTIR (60 -> 65 kg Zero-Setup)
      { exId: 'ex_bench_press_barbell', sets: [{ weight_kg: 60, reps: 10 }, { weight_kg: 60, reps: 10 }, { weight_kg: 60, reps: 10 }] },
      { exId: 'ex_incline_bench_press_barbell', sets: [{ weight_kg: 50, reps: 10 }, { weight_kg: 50, reps: 10 }, { weight_kg: 50, reps: 9 }] },
      { exId: 'ex_shoulder_press_dumbbell', sets: [{ weight_kg: 17, reps: 10 }, { weight_kg: 17, reps: 10 }, { weight_kg: 17, reps: 9 }] },
      { exId: 'ex_lateral_raise_dumbbell', sets: [{ weight_kg: 7, reps: 14 }, { weight_kg: 7, reps: 14 }, { weight_kg: 7, reps: 13 }] },
      { exId: 'ex_skullcrusher_barbell', sets: [{ weight_kg: 25, reps: 12 }, { weight_kg: 25, reps: 11 }, { weight_kg: 25, reps: 10 }] },
    ]),
    makeWorkout('demo-w-3', 'demo-routine-legs', t('Bacak & Core'), 8, 48, 305, [
      { exId: 'ex_squat_barbell', sets: [{ weight_kg: 65, reps: 8 }, { weight_kg: 65, reps: 8 }, { weight_kg: 65, reps: 7 }] },
      { exId: 'ex_romanian_deadlift_barbell', sets: [{ weight_kg: 55, reps: 10 }, { weight_kg: 55, reps: 10 }, { weight_kg: 55, reps: 10 }] },
      { exId: 'ex_leg_extension_machine', sets: [{ weight_kg: 27.5, reps: 15 }, { weight_kg: 27.5, reps: 14 }, { weight_kg: 27.5, reps: 14 }] },
      { exId: 'ex_standing_calf_raise_dumbbell', sets: [{ weight_kg: 12, reps: 14 }, { weight_kg: 12, reps: 14 }, { weight_kg: 12, reps: 13 }] },
      { exId: 'ex_bicycle_crunch', sets: [{ weight_kg: null, reps: 18 }, { weight_kg: null, reps: 18 }, { weight_kg: null, reps: 18 }] },
    ]),
    makeWorkout('demo-w-2', 'demo-routine-pull', t('Çekiş (Sırt · Arka Omuz · Biceps)'), 10, 47, 295, [
      { exId: 'ex_bent_over_row_barbell', sets: [{ weight_kg: 60, reps: 9 }, { weight_kg: 60, reps: 9 }, { weight_kg: 60, reps: 8 }] },
      { exId: 'ex_lat_pulldown_cable', sets: [{ weight_kg: 52.5, reps: 12 }, { weight_kg: 52.5, reps: 11 }, { weight_kg: 52.5, reps: 11 }] },
      { exId: 'ex_rear_delt_reverse_fly_dumbbell', sets: [{ weight_kg: 7, reps: 13 }, { weight_kg: 7, reps: 13 }, { weight_kg: 7, reps: 12 }] },
      { exId: 'ex_bicep_curl_barbell', sets: [{ weight_kg: 25, reps: 10 }, { weight_kg: 25, reps: 9 }, { weight_kg: 25, reps: 9 }] },
      { exId: 'ex_hammer_curl_dumbbell', sets: [{ weight_kg: 12, reps: 12 }, { weight_kg: 12, reps: 12 }, { weight_kg: 12, reps: 12 }] },
    ]),
    makeWorkout('demo-w-1', 'demo-routine-push', t('İtiş (Göğüs · Omuz · Triceps)'), 12, 46, 290, [
      { exId: 'ex_bench_press_barbell', sets: [{ weight_kg: 57.5, reps: 10 }, { weight_kg: 57.5, reps: 10 }, { weight_kg: 57.5, reps: 9 }] },
      { exId: 'ex_incline_bench_press_barbell', sets: [{ weight_kg: 47.5, reps: 10 }, { weight_kg: 47.5, reps: 10 }, { weight_kg: 47.5, reps: 9 }] },
      { exId: 'ex_shoulder_press_dumbbell', sets: [{ weight_kg: 14.5, reps: 12 }, { weight_kg: 14.5, reps: 11 }, { weight_kg: 14.5, reps: 11 }] },
      { exId: 'ex_lateral_raise_dumbbell', sets: [{ weight_kg: 7, reps: 13 }, { weight_kg: 7, reps: 13 }, { weight_kg: 7, reps: 12 }] },
      { exId: 'ex_skullcrusher_barbell', sets: [{ weight_kg: 25, reps: 10 }, { weight_kg: 25, reps: 10 }, { weight_kg: 25, reps: 9 }] },
    ]),
  ];

  // 14-day weight trend (realistic cut with slight daily water fluctuations)
  const todayKey = getLocalDateKey();
  const demoWeights = [
    79.4, 79.3, 79.5, 79.1, 79.0, 78.8, 79.0,
    78.7, 78.6, 78.8, 78.4, 78.3, 78.2, 78.0,
  ];
  const measurements: BodyMeasurement[] = demoWeights.map((w, idx) => {
    const daysBack = demoWeights.length - 1 - idx;
    const dk = shiftDateKey(todayKey, -daysBack);
    const ts = `${dk}T08:15:00.000Z`;
    return {
      id: alloc(),
      profile_id: profile.id,
      date_key: dk,
      weight_kg: w,
      body_fat_pct: idx === 0 ? 17.8 : idx === demoWeights.length - 1 ? 17.2 : null,
      waist_cm: idx === 0 ? 84.5 : idx === demoWeights.length - 1 ? 83.4 : null,
      notes: idx === demoWeights.length - 1 ? t('Sabah aç karnına') : null,
      measured_at: ts,
      created_at: ts,
    };
  });

  // Nutrition logs for today and the past 2 days
  const nutritionLogs: NutritionLogEntry[] = [];
  const addLog = (
    daysBack: number,
    mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack',
    foodId: string,
    grams: number,
    servingLabel: string,
    servingQty = 1
  ) => {
    const f = foodMap.get(foodId);
    if (!f) return;
    const dk = shiftDateKey(todayKey, -daysBack);
    const calc = calculateFoodMacros(f, grams);
    nutritionLogs.push({
      id: alloc(),
      profile_id: profile.id,
      date_key: dk,
      meal_type: mealType,
      food_id: f.id,
      food_name: f.name,
      brand: f.brand,
      serving_label: servingLabel,
      serving_qty: servingQty,
      grams,
      calories: calc.calories,
      protein_g: calc.protein_g,
      carbs_g: calc.carbs_g,
      fat_g: calc.fat_g,
      fiber_g: calc.fiber_g,
      notes: null,
      logged_at: `${dk}T12:00:00.000Z`,
    });
  };

  // Today's meals (partial day so user can add dinner/snack too)
  addLog(0, 'breakfast', 'seed_yumurta_tam', 165, t('3 adet (L)'), 3);
  addLog(0, 'breakfast', 'seed_yulaf_ezmesi', 60, '60 g', 1);
  addLog(0, 'breakfast', 'seed_sut_yarim_yagli', 200, t('1 su bardağı'), 1);
  addLog(0, 'breakfast', 'seed_muz', 120, t('1 orta adet'), 1);
  addLog(0, 'lunch', 'seed_tavuk_gogsu_pis', 200, t('Büyük porsiyon'), 1);
  addLog(0, 'lunch', 'seed_pirinc_pilav_sade', 180, '1 tabak', 1);
  addLog(0, 'lunch', 'seed_suzme_yogurt', 150, '1 kase', 1);
  addLog(0, 'snack', 'seed_badem_cig', 25, t('1 avuç'), 1);

  // Yesterday & 2 days ago (so weekly correlation table is populated)
  for (const d of [1, 2]) {
    addLog(d, 'breakfast', 'seed_yumurta_tam', 165, t('3 adet (L)'), 3);
    addLog(d, 'breakfast', 'seed_yulaf_ezmesi', 70, '70 g', 1);
    addLog(d, 'breakfast', 'seed_sut_yarim_yagli', 200, t('1 su bardağı'), 1);
    addLog(d, 'lunch', 'seed_tavuk_gogsu_pis', 200, t('Büyük porsiyon'), 1);
    addLog(d, 'lunch', 'seed_pirinc_pilav_sade', 200, '1 tabak', 1);
    addLog(d, 'dinner', 'seed_tavuk_gogsu_pis', 180, 'Orta porsiyon', 1);
    addLog(d, 'dinner', 'seed_bulgur_pilav', 180, '1 tabak', 1);
    addLog(d, 'dinner', 'seed_zeytinyagi', 15, t('1.5 yemek kaşığı'), 1.5);
    addLog(d, 'snack', 'seed_suzme_yogurt', 180, '1 kase', 1);
    addLog(d, 'snack', 'seed_muz', 120, t('1 orta adet'), 1);
  }

  // Hydration logs for today & past 2 days
  const hydrationLogs: HydrationLogEntry[] = [
    { id: alloc(), profile_id: profile.id, date_key: todayKey, amount_ml: 500, logged_at: `${todayKey}T08:30:00.000Z` },
    { id: alloc(), profile_id: profile.id, date_key: todayKey, amount_ml: 500, logged_at: `${todayKey}T11:45:00.000Z` },
    { id: alloc(), profile_id: profile.id, date_key: todayKey, amount_ml: 500, logged_at: `${todayKey}T14:20:00.000Z` },
    { id: alloc(), profile_id: profile.id, date_key: todayKey, amount_ml: 250, logged_at: `${todayKey}T16:10:00.000Z` },
    { id: alloc(), profile_id: profile.id, date_key: shiftDateKey(todayKey, -1), amount_ml: 2800, logged_at: `${shiftDateKey(todayKey, -1)}T20:00:00.000Z` },
    { id: alloc(), profile_id: profile.id, date_key: shiftDateKey(todayKey, -2), amount_ml: 3100, logged_at: `${shiftDateKey(todayKey, -2)}T20:00:00.000Z` },
  ];

  const calorieBurnLogs: CalorieBurnLogEntry[] = [
    {
      id: alloc(),
      profile_id: profile.id,
      date_key: todayKey,
      title: t('Bisiklet Sürme'),
      calories: 300,
      duration_minutes: 40,
      notes: t('Sahil turu'),
      logged_at: `${todayKey}T17:30:00.000Z`,
    },
  ];

  return {
    version: 1,
    isDemoData: true,
    nextIntId: nextId,
    profiles: [profile],
    gyms: [makeDefaultGym(nowIso, profile)],
    exercises,
    routines,
    workouts,
    foods,
    recipeItems: [],
    measurements,
    nutritionLogs,
    hydrationLogs,
    calorieBurnLogs,
    routineVersions: [],
  };
}
