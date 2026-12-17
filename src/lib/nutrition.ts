import type {
  ActivityLevel,
  BiologicalSex,
  BodyMeasurement,
  DailyMovementLevel,
  FoodCategory,
  FoodItem,
  FoodServing,
  FoodSource,
  GoalMode,
  MealType,
  NutritionGoals,
  WeightSummary,
  WeightTrendPoint,
} from './types';
import { msg, localeTag, t } from './i18n';

export const DEFAULT_NUTRITION_GOALS: NutritionGoals = {
  calorie_target: 2200,
  protein_g: 150,
  carbs_g: 230,
  fat_g: 70,
  water_ml: 3500,
  target_weight_kg: null,
  height_cm: 178,
  birth_year: 1995,
  sex: 'male',
  activity_level: 'moderate',
  daily_movement_level: 'mostly_sitting',
  goal_mode: 'maintain',
};

export const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: msg('Kahvaltı'),
  lunch: msg('Öğle'),
  dinner: msg('Akşam'),
  snack: msg('Ara Öğün'),
};

export const FOOD_CATEGORY_LABELS: Record<FoodCategory, string> = {
  protein: msg('Et, Tavuk & Yumurta'),
  dairy: msg('Süt & Peynir'),
  grain: msg('Tahıl & Ekmek'),
  legume: msg('Baklagil'),
  fat: msg('Yağ & Kuruyemiş'),
  fruit: msg('Meyve'),
  vegetable: msg('Sebze'),
  meal: msg('Yemek & Hazır'),
  drink: msg('İçecek'),
  snack: msg('Atıştırmalık'),
  other: msg('Diğer'),
};

export const FOOD_SOURCE_LABELS: Record<FoodSource, string> = {
  seed: msg('Temel'),
  custom: msg('Özel'),
  openfoodfacts: msg('Market'),
  recipe: msg('Tarif'),
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: msg('Hareketsiz (Masa başı)'),
  light: msg('Hafif Aktif (Haftada 1-2 gün)'),
  moderate: msg('Orta Aktif (Haftada 3-4 gün)'),
  active: msg('Çok Aktif (Haftada 5-6 gün)'),
  very_active: msg('Ekstra Aktif (Ağır iş / çift idman)'),
};

export const DAILY_MOVEMENT_LABELS: Record<DailyMovementLevel, string> = {
  mostly_sitting: msg('Çoğunlukla oturarak (masa başı)'),
  light: msg('Hafif hareketli (kısa yürüyüşler / ev işleri)'),
  moderate: msg('Günün önemli kısmı ayakta veya yürüyerek'),
  high: msg('Gün boyu hareketli iş / uzun yürüyüşler'),
  very_high: msg('Çok yoğun fiziksel iş'),
};

export const GOAL_MODE_LABELS: Record<GoalMode, string> = {
  cut: msg('Yağ Yakımı (-400 kcal)'),
  maintain: msg('Kilo Koruma'),
  bulk: msg('Temiz Kas Kazanımı (+250 kcal)'),
};

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const DAILY_MOVEMENT_MULTIPLIERS: Record<DailyMovementLevel, number> = {
  mostly_sitting: 1.2,
  light: 1.3,
  moderate: 1.4,
  high: 1.5,
  very_high: 1.6,
};

function roundTo(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function clampPositive(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function normalizeNutritionGoals(raw: unknown): NutritionGoals {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_NUTRITION_GOALS };
  }
  const obj = raw as Record<string, unknown>;
  const sex: BiologicalSex = obj.sex === 'female' ? 'female' : 'male';
  const activityLevel: ActivityLevel =
    obj.activity_level === 'sedentary' ||
    obj.activity_level === 'light' ||
    obj.activity_level === 'moderate' ||
    obj.activity_level === 'active' ||
    obj.activity_level === 'very_active'
      ? obj.activity_level
      : 'moderate';
  const goalMode: GoalMode =
    obj.goal_mode === 'cut' || obj.goal_mode === 'maintain' || obj.goal_mode === 'bulk'
      ? obj.goal_mode
      : 'maintain';
  const dailyMovementLevel: DailyMovementLevel =
    obj.daily_movement_level === 'mostly_sitting' ||
    obj.daily_movement_level === 'light' ||
    obj.daily_movement_level === 'moderate' ||
    obj.daily_movement_level === 'high' ||
    obj.daily_movement_level === 'very_high'
      ? obj.daily_movement_level
      : 'mostly_sitting';

  const targetWeightRaw =
    obj.target_weight_kg === null || obj.target_weight_kg === undefined || obj.target_weight_kg === ''
      ? null
      : Number(obj.target_weight_kg);
  const heightRaw =
    obj.height_cm === null || obj.height_cm === undefined || obj.height_cm === ''
      ? DEFAULT_NUTRITION_GOALS.height_cm
      : Number(obj.height_cm);
  const birthYearRaw =
    obj.birth_year === null || obj.birth_year === undefined || obj.birth_year === ''
      ? DEFAULT_NUTRITION_GOALS.birth_year
      : Number(obj.birth_year);

  return {
    calorie_target: Math.round(clampPositive(obj.calorie_target, DEFAULT_NUTRITION_GOALS.calorie_target, 1200, 8000)),
    protein_g: Math.round(clampPositive(obj.protein_g, DEFAULT_NUTRITION_GOALS.protein_g, 40, 500)),
    carbs_g: Math.round(clampPositive(obj.carbs_g, DEFAULT_NUTRITION_GOALS.carbs_g, 20, 1000)),
    fat_g: Math.round(clampPositive(obj.fat_g, DEFAULT_NUTRITION_GOALS.fat_g, 25, 350)),
    water_ml: Math.round(clampPositive(obj.water_ml, DEFAULT_NUTRITION_GOALS.water_ml, 1000, 8000)),
    target_weight_kg:
      targetWeightRaw !== null && Number.isFinite(targetWeightRaw) && targetWeightRaw >= 30 && targetWeightRaw <= 250
        ? roundTo(targetWeightRaw, 1)
        : null,
    height_cm:
      heightRaw !== null && Number.isFinite(heightRaw) && heightRaw >= 100 && heightRaw <= 240
        ? Math.round(heightRaw)
        : null,
    birth_year:
      birthYearRaw !== null && Number.isFinite(birthYearRaw) && birthYearRaw >= 1930 && birthYearRaw <= 2018
        ? Math.round(birthYearRaw)
        : null,
    sex,
    activity_level: activityLevel,
    daily_movement_level: dailyMovementLevel,
    goal_mode: goalMode,
  };
}

export function parseNutritionGoals(raw: unknown): NutritionGoals {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { ...DEFAULT_NUTRITION_GOALS };
  }
  try {
    return normalizeNutritionGoals(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_NUTRITION_GOALS };
  }
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) {
    return new Date();
  }
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const d = Number(match[3]);
  return new Date(y, m, d, 12, 0, 0, 0);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const dt = parseLocalDateKey(dateKey);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateKey(dt);
}

export function diffDateKeysDays(laterKey: string, earlierKey: string): number {
  const a = parseLocalDateKey(laterKey).getTime();
  const b = parseLocalDateKey(earlierKey).getTime();
  return Math.round((a - b) / 86_400_000);
}

export function formatDateLabel(dateKey: string, todayKey = getLocalDateKey()): string {
  if (dateKey === todayKey) return t('Bugün');
  if (dateKey === shiftDateKey(todayKey, -1)) return t('Dün');
  if (dateKey === shiftDateKey(todayKey, 1)) return t('Yarın');
  const dt = parseLocalDateKey(dateKey);
  return dt.toLocaleDateString(localeTag(), {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
  });
}

export function formatShortDate(dateKey: string): string {
  const dt = parseLocalDateKey(dateKey);
  return dt.toLocaleDateString(localeTag(), {
    day: 'numeric',
    month: 'short',
  });
}

export function formatShortDateWithYearIfDifferent(
  dateKey: string,
  refDateKey = getLocalDateKey()
): string {
  const short = formatShortDate(dateKey);
  if (dateKey.slice(0, 4) !== refDateKey.slice(0, 4)) {
    return `${short} ${dateKey.slice(0, 4)}`;
  }
  return short;
}

export function formatMonthYear(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!match) return monthKey;
  const dt = new Date(Number(match[1]), Number(match[2]) - 1, 1, 12, 0, 0, 0);
  const formatted = dt.toLocaleDateString(localeTag(), {
    month: 'long',
    year: 'numeric',
  });
  return formatted.charAt(0).toLocaleUpperCase(localeTag()) + formatted.slice(1);
}

export interface TdeeSuggestionResult {
  bmr: number;
  tdee: number;
  calorie_target: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

/**
 * Calculates Basal Metabolic Rate (BMR) using the Mifflin-St Jeor equation.
 */
export function calculateBmr(params: {
  weight_kg: number;
  height_cm: number;
  age: number;
  sex: BiologicalSex;
}): number {
  const weight = clampPositive(params.weight_kg, 75, 35, 250);
  const height = clampPositive(params.height_cm, 175, 110, 230);
  const age = clampPositive(params.age, 30, 14, 95);
  const sexOffset = params.sex === 'female' ? -161 : 5;
  return Math.round(10 * weight + 6.25 * height - 5 * age + sexOffset);
}

export function calculateDailyMovementCalories(bmr: number, level: DailyMovementLevel): number {
  const safeBmr = clampPositive(bmr, 0, 0, 10000);
  return Math.round(safeBmr * (DAILY_MOVEMENT_MULTIPLIERS[level] - 1));
}

export function calculateCalibratedMovementCalories(params: {
  asOfDateKey: string;
  bmr: number;
  intakeRows: Array<{ date_key: string; calories: number }>;
  weightRows: Array<{ date_key: string; weight_kg: number }>;
  exerciseCalories: number;
}): number | null {
  const windowDays = 28;
  const windowStart = shiftDateKey(params.asOfDateKey, -(windowDays - 1));
  const intakeByDate = new Map<string, number>();
  for (const row of params.intakeRows) {
    if (row.date_key < windowStart || row.date_key > params.asOfDateKey) continue;
    intakeByDate.set(row.date_key, (intakeByDate.get(row.date_key) ?? 0) + row.calories);
  }
  const loggedIntake = [...intakeByDate.values()].filter((calories) => calories > 0);
  if (loggedIntake.length < 21) return null;

  const weightRows = params.weightRows
    .filter(
      (row) =>
        row.date_key >= windowStart &&
        row.date_key <= params.asOfDateKey &&
        Number.isFinite(row.weight_kg)
    )
    .sort((a, b) => a.date_key.localeCompare(b.date_key));
  if (
    weightRows.length < 4 ||
    diffDateKeysDays(weightRows[weightRows.length - 1].date_key, weightRows[0].date_key) < 21
  ) {
    return null;
  }

  const firstWeightDate = weightRows[0].date_key;
  const dayOffsets = weightRows.map((row) => diffDateKeysDays(row.date_key, firstWeightDate));
  const meanDay = dayOffsets.reduce((sum, day) => sum + day, 0) / dayOffsets.length;
  const meanWeight = weightRows.reduce((sum, row) => sum + row.weight_kg, 0) / weightRows.length;
  const variance = dayOffsets.reduce((sum, day) => sum + (day - meanDay) ** 2, 0);
  if (variance <= 0) return null;
  const weightSlopePerDay =
    dayOffsets.reduce(
      (sum, day, index) => sum + (day - meanDay) * (weightRows[index].weight_kg - meanWeight),
      0
    ) / variance;

  const averageIntake = loggedIntake.reduce((sum, calories) => sum + calories, 0) / loggedIntake.length;
  const averageExerciseCalories = Math.max(0, params.exerciseCalories) / windowDays;
  const observedTdee = averageIntake - weightSlopePerDay * 7700;
  const safeBmr = clampPositive(params.bmr, 0, 0, 10000);
  const movementCalories = Math.round(observedTdee - averageExerciseCalories - safeBmr);
  if (!Number.isFinite(movementCalories) || movementCalories < 0 || movementCalories > safeBmr) {
    return null;
  }
  return movementCalories;
}

/**
 * Estimates calories burned during a workout using MET values, body weight, and active duration.
 */
export function estimateWorkoutCalories(params: {
  durationMinutes: number;
  weightKg?: number | null;
  exercises?: Array<{
    type?: string;
    primary_muscle_group?: string;
    sets?: Array<{ completed?: boolean; duration_seconds?: number | null }>;
  }>;
}): number {
  const weight = clampPositive(params.weightKg ?? 75, 75, 35, 250);
  let completedSets = 0;
  let totalSets = 0;
  let cardioCompletedSets = 0;
  let cardioTotalSets = 0;

  for (const ex of params.exercises || []) {
    const isCardio = ex.primary_muscle_group === 'cardio' || ex.type === 'distance_duration';
    for (const s of ex.sets || []) {
      totalSets++;
      if (isCardio) cardioTotalSets++;
      if (s.completed) {
        completedSets++;
        if (isCardio) cardioCompletedSets++;
      }
    }
  }

  const useCompleted = completedSets > 0;
  const activeSets = useCompleted ? completedSets : totalSets;
  const cardioSets = useCompleted ? cardioCompletedSets : cardioTotalSets;

  let durationMin = Math.max(0, Number(params.durationMinutes) || 0);
  if (durationMin <= 0 && activeSets > 0) {
    durationMin = activeSets * 3;
  }
  if (durationMin <= 0) return 0;

  const cardioShare = activeSets > 0 ? cardioSets / activeSets : 0;
  const setsPerMin = activeSets / Math.max(1, durationMin);
  const strengthMet = Math.min(5.0, 4.3 + Math.min(1.7, setsPerMin * 3.5));
  const grossMet = strengthMet * (1 - cardioShare) + 6.5 * cardioShare;
  // Net (active) calories: daily totals add BMR separately, so subtract the
  // resting 1 MET share to avoid double-counting it.
  const met = Math.max(0, grossMet - 1);

  return Math.min(5000, Math.max(0, Math.round(met * weight * (durationMin / 60))));
}

/**
 * Calculates BMR, TDEE, and balanced daily macro targets using Mifflin-St Jeor.
 * Enforces safe minimum calorie floors to prevent extreme crash-diet targets.
 */
export function calculateTdeeSuggestion(params: {
  weight_kg: number;
  height_cm: number;
  age: number;
  sex: BiologicalSex;
  activity_level: ActivityLevel;
  goal_mode: GoalMode;
}): TdeeSuggestionResult {
  const weight = clampPositive(params.weight_kg, 75, 35, 250);
  const bmr = calculateBmr({
    weight_kg: weight,
    height_cm: params.height_cm,
    age: params.age,
    sex: params.sex,
  });
  const multiplier = ACTIVITY_MULTIPLIERS[params.activity_level] ?? 1.55;
  const tdee = Math.round(bmr * multiplier);

  const delta = params.goal_mode === 'cut' ? -400 : params.goal_mode === 'bulk' ? 250 : 0;
  const safeFloor = params.sex === 'female' ? 1400 : 1600;
  const calorie_target = Math.max(safeFloor, Math.round((tdee + delta) / 10) * 10);

  const proteinFactor = params.goal_mode === 'cut' ? 2.0 : 1.8;
  const protein_g = Math.round(weight * proteinFactor);
  const fat_g = Math.max(45, Math.round((calorie_target * 0.27) / 9));
  const remainingKcal = calorie_target - protein_g * 4 - fat_g * 9;
  const carbs_g = Math.max(50, Math.round(remainingKcal / 4));

  return {
    bmr,
    tdee,
    calorie_target,
    protein_g,
    carbs_g,
    fat_g,
  };
}

export function calculateFoodMacros(
  food: Pick<
    FoodItem,
    'calories_per_100' | 'protein_per_100' | 'carbs_per_100' | 'fat_per_100' | 'fiber_per_100'
  >,
  grams: number
): {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
} {
  const safeGrams = Math.max(0, Number.isFinite(grams) ? grams : 0);
  const ratio = safeGrams / 100;
  const rawCalories = food.calories_per_100 * ratio;
  return {
    calories: rawCalories >= 10 ? Math.round(rawCalories) : roundTo(rawCalories, 1),
    protein_g: roundTo(food.protein_per_100 * ratio, 1),
    carbs_g: roundTo(food.carbs_per_100 * ratio, 1),
    fat_g: roundTo(food.fat_per_100 * ratio, 1),
    fiber_g: roundTo(food.fiber_per_100 * ratio, 1),
  };
}

export function aggregateRecipeMacros(
  items: Array<{
    grams: number;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    fiber_g: number;
  }>
): {
  total_grams: number;
  total_calories: number;
  total_protein_g: number;
  total_carbs_g: number;
  total_fat_g: number;
  total_fiber_g: number;
  calories_per_100: number;
  protein_per_100: number;
  carbs_per_100: number;
  fat_per_100: number;
  fiber_per_100: number;
} {
  const total_grams = roundTo(
    items.reduce((sum, item) => sum + Math.max(0, Number(item.grams) || 0), 0),
    1
  );
  const total_calories = Math.round(items.reduce((sum, item) => sum + (Number(item.calories) || 0), 0));
  const total_protein_g = roundTo(
    items.reduce((sum, item) => sum + (Number(item.protein_g) || 0), 0),
    1
  );
  const total_carbs_g = roundTo(
    items.reduce((sum, item) => sum + (Number(item.carbs_g) || 0), 0),
    1
  );
  const total_fat_g = roundTo(
    items.reduce((sum, item) => sum + (Number(item.fat_g) || 0), 0),
    1
  );
  const total_fiber_g = roundTo(
    items.reduce((sum, item) => sum + (Number(item.fiber_g) || 0), 0),
    1
  );

  if (total_grams <= 0) {
    return {
      total_grams: 0,
      total_calories,
      total_protein_g,
      total_carbs_g,
      total_fat_g,
      total_fiber_g,
      calories_per_100: 0,
      protein_per_100: 0,
      carbs_per_100: 0,
      fat_per_100: 0,
      fiber_per_100: 0,
    };
  }

  const factor = 100 / total_grams;
  return {
    total_grams,
    total_calories,
    total_protein_g,
    total_carbs_g,
    total_fat_g,
    total_fiber_g,
    calories_per_100: roundTo(total_calories * factor, 1),
    protein_per_100: roundTo(total_protein_g * factor, 1),
    carbs_per_100: roundTo(total_carbs_g * factor, 1),
    fat_per_100: roundTo(total_fat_g * factor, 1),
    fiber_per_100: roundTo(total_fiber_g * factor, 1),
  };
}

export function normalizeServings(raw: unknown): FoodServing[] {
  if (!Array.isArray(raw)) return [];
  const result: FoodServing[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const label = typeof obj.label === 'string' ? obj.label.trim() : '';
    const grams = Number(obj.grams);
    if (!label || !Number.isFinite(grams) || grams <= 0) continue;
    const key = label.toLocaleLowerCase('tr-TR');
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ label, grams: roundTo(grams, 1) });
  }
  return result;
}

/**
 * Computes 7-day calendar trailing moving average trend, deltas, weekly rate,
 * and estimated target date for weigh-in measurements.
 */
export function computeWeightTrend(
  measurements: BodyMeasurement[],
  targetWeightKg: number | null
): WeightSummary {
  if (measurements.length === 0) {
    return {
      first: null,
      latest: null,
      total_change_kg: null,
      total_count: 0,
      trend_kg: null,
      delta_7d_kg: null,
      delta_30d_kg: null,
      weekly_rate_kg: null,
      remaining_to_target_kg: null,
      estimated_target_date: null,
      points: [],
    };
  }

  const sorted = [...measurements].sort((a, b) => a.date_key.localeCompare(b.date_key));
  const points: WeightTrendPoint[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    const windowValues: number[] = [];
    for (let j = i; j >= 0; j--) {
      const diff = diffDateKeysDays(current.date_key, sorted[j].date_key);
      if (diff <= 6 && diff >= 0) {
        windowValues.push(sorted[j].weight_kg);
      } else if (diff > 6) {
        break;
      }
    }
    const avg =
      windowValues.length > 0
        ? windowValues.reduce((sum, v) => sum + v, 0) / windowValues.length
        : current.weight_kg;

    points.push({
      id: current.id,
      date_key: current.date_key,
      weight_kg: roundTo(current.weight_kg, 2),
      trend_kg: roundTo(avg, 2),
      delta_prev_kg: i > 0 ? roundTo(current.weight_kg - sorted[i - 1].weight_kg, 2) : null,
      body_fat_pct: current.body_fat_pct,
      waist_cm: current.waist_cm,
      notes: current.notes,
    });
  }

  const firstMeasurement = sorted[0];
  const latestMeasurement = sorted[sorted.length - 1];
  const total_change_kg =
    sorted.length >= 2
      ? roundTo(latestMeasurement.weight_kg - firstMeasurement.weight_kg, 2)
      : null;
  const total_count = sorted.length;
  const latestPoint = points[points.length - 1];
  const latestDateKey = latestPoint.date_key;

  const findPointNearDaysAgo = (daysAgo: number): WeightTrendPoint | null => {
    const targetKey = shiftDateKey(latestDateKey, -daysAgo);
    let best: WeightTrendPoint | null = null;
    for (const p of points) {
      if (p.date_key <= targetKey) {
        best = p;
      } else {
        break;
      }
    }
    if (!best && points.length >= 2) {
      const span = diffDateKeysDays(latestDateKey, points[0].date_key);
      if (span >= Math.min(daysAgo, 3) && points[0].date_key !== latestDateKey) {
        best = points[0];
      }
    }
    return best && best.date_key !== latestDateKey ? best : null;
  };

  const p7 = findPointNearDaysAgo(7);
  const p30 = findPointNearDaysAgo(30);
  const delta_7d_kg = p7 ? roundTo(latestPoint.trend_kg - p7.trend_kg, 2) : null;
  const delta_30d_kg = p30 ? roundTo(latestPoint.trend_kg - p30.trend_kg, 2) : null;

  // Weekly rate calculated from points within the last 14 days (falling back to 30 days)
  let rateBase: WeightTrendPoint | null = null;
  for (const p of points) {
    const days = diffDateKeysDays(latestDateKey, p.date_key);
    if (days >= 3 && days <= 14) {
      rateBase = p;
      break;
    }
  }
  if (!rateBase) {
    for (const p of points) {
      const days = diffDateKeysDays(latestDateKey, p.date_key);
      if (days >= 3 && days <= 30) {
        rateBase = p;
        break;
      }
    }
  }

  let weekly_rate_kg: number | null = null;
  if (rateBase) {
    const spanDays = diffDateKeysDays(latestDateKey, rateBase.date_key);
    if (spanDays >= 3) {
      weekly_rate_kg = roundTo(((latestPoint.trend_kg - rateBase.trend_kg) / spanDays) * 7, 2);
    }
  }

  let remaining_to_target_kg: number | null = null;
  let estimated_target_date: string | null = null;
  if (targetWeightKg !== null && Number.isFinite(targetWeightKg)) {
    const diffToTarget = roundTo(targetWeightKg - latestPoint.trend_kg, 2);
    remaining_to_target_kg = diffToTarget;
    if (Math.abs(diffToTarget) < 0.05) {
      estimated_target_date = latestDateKey;
    } else if (
      weekly_rate_kg !== null &&
      Math.abs(weekly_rate_kg) >= 0.05 &&
      Math.sign(diffToTarget) === Math.sign(weekly_rate_kg)
    ) {
      const daysNeeded = Math.round((diffToTarget / weekly_rate_kg) * 7);
      if (daysNeeded > 0 && daysNeeded <= 730) {
        estimated_target_date = shiftDateKey(latestDateKey, daysNeeded);
      }
    }
  }

  return {
    first: firstMeasurement,
    latest: latestMeasurement,
    total_change_kg,
    total_count,
    trend_kg: latestPoint.trend_kg,
    delta_7d_kg,
    delta_30d_kg,
    weekly_rate_kg,
    remaining_to_target_kg,
    estimated_target_date,
    points,
  };
}
