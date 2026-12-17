export type ExerciseType =
  | 'weight_reps'
  | 'reps_only'
  | 'duration'
  | 'distance_duration'
  | 'weight_duration'
  | 'bodyweight_reps'
  | 'assisted_bodyweight'
  | 'weighted_bodyweight'
  | string;

export type SetType = 'normal' | 'warmup' | 'dropset' | 'failure';

export type ThemeMode = 'dark' | 'light';

export type PlateBoreType = 'wide' | 'narrow';

export interface PlateInventoryItem {
  weight_kg: number;
  count: number;
  bore?: PlateBoreType;
}

export type PlateBoreFilter = 'all' | PlateBoreType;

export interface BarInventoryItem {
  id: string;
  name: string;
  bar_weight_kg: number;
  bore: PlateBoreFilter;
  single_sided?: boolean;
  max_load_kg?: number | null;
  supports_pair?: boolean;
}

export interface StationPreset {
  id: string;
  name: string;
  bar_id: string;
  quantity: number;
  plates_per_side: number[];
  usage?: string | null;
}

export interface Gym {
  id: string;
  name: string;
  plate_inventory: PlateInventoryItem[];
  bar_inventory: BarInventoryItem[];
  station_presets: StationPreset[];
  fixed_dumbbells: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  name: string;
  avatar_color: string;
  theme: ThemeMode;
  active_gym_id: string;
  plate_inventory: PlateInventoryItem[];
  bar_inventory: BarInventoryItem[];
  station_presets: StationPreset[];
  fixed_dumbbells: boolean;
  nutrition_goals: NutritionGoals;
  created_at: string;
}

export interface ExerciseTemplate {
  id: string;
  title: string;
  type: ExerciseType;
  primary_muscle_group: string;
  secondary_muscle_groups: string[];
  equipment: string;
  is_custom: boolean;
  is_archived?: boolean;
  thumbnail_url: string | null;
  video_url: string | null;
  description: string | null;
  instructions: string[];
  created_at: string;
}

export interface RoutineSet {
  id?: number;
  sort_order?: number;
  type: SetType;
  weight_kg: number | null;
  reps: number | null;
  rep_range_start: number | null;
  rep_range_end: number | null;
  duration_seconds: number | null;
  distance_meters: number | null;
  custom_metric: number | null;
}

export interface RoutineExercise {
  id?: number;
  exercise_template_id: string;
  sort_order?: number;
  notes: string | null;
  rest_seconds: number;
  superset_id: number | null;
  title?: string;
  type?: ExerciseType;
  primary_muscle_group?: string;
  secondary_muscle_groups?: string[];
  equipment?: string;
  thumbnail_url?: string | null;
  video_url?: string | null;
  sets: RoutineSet[];
}

export interface Routine {
  id: string;
  profile_id: string;
  title: string;
  notes: string | null;
  sort_order: number;
  /** Planned training days, 0 = Sunday (Date.getDay()). Empty for routines without fixed days. */
  weekdays: number[];
  created_at: string;
  updated_at: string;
  exercises: RoutineExercise[];
}

export interface WorkoutSet {
  id?: number;
  sort_order?: number;
  type: SetType;
  weight_kg: number | null;
  reps: number | null;
  duration_seconds: number | null;
  distance_meters: number | null;
  rpe: number | null;
  custom_metric: number | null;
  completed: boolean;
}

export interface WorkoutExercise {
  id?: number;
  exercise_template_id: string;
  title: string;
  sort_order?: number;
  notes: string | null;
  superset_id: number | null;
  type?: ExerciseType;
  primary_muscle_group?: string;
  secondary_muscle_groups?: string[];
  equipment?: string;
  thumbnail_url?: string | null;
  video_url?: string | null;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  profile_id: string;
  routine_id: string | null;
  title: string;
  description: string | null;
  calories_burned?: number | null;
  start_time: string;
  end_time: string;
  created_at: string;
  updated_at: string;
  exercises: WorkoutExercise[];
}

export interface AuditItem {
  routine_id: string;
  routine_title: string;
  workout_date: string;
  prev_workout_date: string | null;
  exercise_template_id: string;
  exercise_title: string;
  tag: 'ARTIŞ' | 'DÜŞÜŞ' | 'HEDEF' | 'KİLO ARTIR';
  workout_max_weight: number;
  routine_max_weight: number;
  prev_max_weight: number | null;
  workout_summary: string;
  routine_summary: string;
  note: string | null;
  recommended_weight_kg?: number | null;
  recommended_pct?: number | null;
  recommended_bar_name?: string | null;
  recommended_plate_hint?: string | null;
  at_equipment_limit?: boolean;
}

export interface ActiveWorkoutDraft {
  id: string;
  profile_id: string;
  routine_id: string | null;
  title: string;
  description: string;
  start_time: string;
  exercises: Array<{
    draft_key: string;
    exercise_template_id: string;
    title: string;
    type: ExerciseType;
    primary_muscle_group: string;
    equipment: string;
    thumbnail_url: string | null;
    notes: string;
    rest_seconds: number;
    superset_id: number | null;
    /** The lifter's own collapse/expand choice; unset lets the card follow its status. */
    collapsed?: boolean;
    previous_sets: WorkoutSet[];
    sets: Array<{
      draft_key: string;
      type: SetType;
      weight_kg: string;
      reps: string;
      rep_range_start: number | null;
      rep_range_end: number | null;
      duration_seconds: string;
      distance_meters: string;
      rpe: string;
      completed: boolean;
    }>;
  }>;
}

export interface WeeklyStatBucket {
  week_start: string;
  label: string;
  duration_minutes: number;
  total_reps: number;
  total_volume_kg: number;
  workout_count: number;
}

export interface CalendarWorkoutItem {
  id: string;
  title: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  date_key: string;
}

export interface ExercisePR {
  max_weight: number;
  max_e1rm: number;
  max_volume: number;
}

export interface ExerciseSessionPoint {
  workout_id: string;
  workout_title: string;
  start_time: string;
  max_weight: number;
  max_e1rm: number;
  session_volume: number;
  total_reps: number;
  set_count: number;
}

export interface ExerciseStats {
  total_sessions: number;
  total_sets: number;
  total_reps: number;
  total_volume_kg: number;
  avg_session_volume_kg: number;
  max_weight: number;
  max_weight_date: string | null;
  max_e1rm: number;
  max_e1rm_date: string | null;
  best_set_volume: number;
  best_set_label: string | null;
  best_session_volume: number;
  best_session_date: string | null;
  first_workout_date: string | null;
  last_workout_date: string | null;
  sessions: ExerciseSessionPoint[];
}

export interface HeatmapWorkoutExerciseItem {
  primary_muscle_group: string;
  secondary_muscle_groups: string[];
  sets: Array<{ duration_seconds: number | null }>;
}

export interface ProfileStatsResponse {
  total_workouts: number;
  total_volume_kg: number;
  total_sets: number;
  this_week_duration_minutes: number;
  this_week_reps: number;
  this_week_volume_kg: number;
  week_streak: number;
  weekly: WeeklyStatBucket[];
  daily_30d: WeeklyStatBucket[];
  calendar_workouts: CalendarWorkoutItem[];
  heatmap_7d: HeatmapWorkoutExerciseItem[];
  heatmap_30d: HeatmapWorkoutExerciseItem[];
  duration_7d_minutes: number;
  duration_30d_minutes: number;
}

// ---------------- Nutrition & Weight Tracking ----------------

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type FoodSource = 'seed' | 'custom' | 'openfoodfacts' | 'recipe';

export type FoodCategory =
  | 'protein'
  | 'dairy'
  | 'grain'
  | 'fruit'
  | 'vegetable'
  | 'fat'
  | 'legume'
  | 'meal'
  | 'drink'
  | 'snack'
  | 'other';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';

export type DailyMovementLevel = 'mostly_sitting' | 'light' | 'moderate' | 'high' | 'very_high';

export type GoalMode = 'cut' | 'maintain' | 'bulk';

export type BiologicalSex = 'male' | 'female';

export interface NutritionGoals {
  calorie_target: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  water_ml: number;
  target_weight_kg: number | null;
  height_cm: number | null;
  birth_year: number | null;
  sex: BiologicalSex;
  activity_level: ActivityLevel;
  daily_movement_level: DailyMovementLevel;
  goal_mode: GoalMode;
}

export interface BodyMeasurement {
  id: number;
  profile_id: string;
  date_key: string;
  weight_kg: number;
  body_fat_pct: number | null;
  waist_cm: number | null;
  notes: string | null;
  measured_at: string;
  created_at: string;
}

export interface WeightTrendPoint {
  id: number;
  date_key: string;
  weight_kg: number;
  trend_kg: number;
  delta_prev_kg: number | null;
  body_fat_pct: number | null;
  waist_cm: number | null;
  notes: string | null;
}

export interface WeightSummary {
  first: BodyMeasurement | null;
  latest: BodyMeasurement | null;
  total_change_kg: number | null;
  total_count: number;
  trend_kg: number | null;
  delta_7d_kg: number | null;
  delta_30d_kg: number | null;
  weekly_rate_kg: number | null;
  remaining_to_target_kg: number | null;
  estimated_target_date: string | null;
  points: WeightTrendPoint[];
}

export interface FoodServing {
  label: string;
  grams: number;
}

export interface FoodItem {
  id: string;
  name: string;
  brand: string | null;
  barcode: string | null;
  category: FoodCategory;
  source: FoodSource;
  base_unit: 'g' | 'ml';
  calories_per_100: number;
  protein_per_100: number;
  carbs_per_100: number;
  fat_per_100: number;
  fiber_per_100: number;
  servings: FoodServing[];
  is_archived: boolean;
  created_at: string;
  updated_at: string;
  last_serving_label?: string | null;
  last_serving_qty?: number | null;
  last_grams?: number | null;
  use_count?: number;
}

export interface RecipeIngredientItem {
  id?: number;
  recipe_food_id?: string;
  ingredient_food_id: string | null;
  ingredient_name: string;
  serving_label: string;
  serving_qty: number;
  grams: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  sort_order?: number;
}

export interface RecipeFoodItem extends FoodItem {
  items: RecipeIngredientItem[];
}

export interface NutritionLogEntry {
  id: number;
  profile_id: string;
  date_key: string;
  meal_type: MealType;
  food_id: string | null;
  food_name: string;
  brand: string | null;
  serving_label: string;
  serving_qty: number;
  grams: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  notes: string | null;
  logged_at: string;
}

export interface DailyNutritionTotals {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
}

export interface HydrationLogEntry {
  id: number;
  profile_id: string;
  date_key: string;
  amount_ml: number;
  logged_at: string;
}

export interface DailyWorkoutBadge {
  id: string;
  title: string;
  duration_minutes: number;
  total_volume_kg: number;
  calories_burned: number | null;
}

export interface CalorieBurnLogEntry {
  id: number;
  profile_id: string;
  date_key: string;
  title: string;
  calories: number;
  duration_minutes: number | null;
  notes: string | null;
  logged_at: string;
}

export interface DailyEnergyBalance {
  bmr: number;
  sedentary_bmr: number;
  movement_calories: number;
  base_burn_calories: number;
  calorie_estimate_source: 'movement_level' | 'weight_trend';
  weight_kg_used: number;
  has_weight_measurement: boolean;
  workout_calories: number;
  manual_burn_calories: number;
  exercise_calories: number;
}

export interface DailyNutritionResponse {
  date_key: string;
  goals: NutritionGoals;
  totals: DailyNutritionTotals;
  meals: Record<MealType, NutritionLogEntry[]>;
  hydration_ml: number;
  hydration_entries: HydrationLogEntry[];
  /** Any water logged in the last 30 days; the card stays hidden otherwise. */
  hydration_recent: boolean;
  workouts: DailyWorkoutBadge[];
  burn_entries: CalorieBurnLogEntry[];
  energy_balance: DailyEnergyBalance;
}

export interface NutritionReportDay {
  date_key: string;
  has_logs: boolean;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  bmr_calories: number;
  movement_calories: number;
  workout_calories: number;
  manual_burn_calories: number;
  burned_calories: number;
  net_calories: number | null;
}

export interface NutritionWeekReport {
  week_start: string;
  week_end: string;
  days: NutritionReportDay[];
  days_logged: number;
  avg_calories: number | null;
  avg_protein_g: number | null;
  avg_carbs_g: number | null;
  avg_fat_g: number | null;
  total_intake_calories: number | null;
  total_burned_calories: number | null;
  total_deficit_calories: number | null;
  estimated_weight_change_kg: number | null;
  calorie_estimate_source: 'movement_level' | 'weight_trend';
  goals: NutritionGoals;
}

export interface WeeklyCorrelationBucket {
  week_start: string;
  label: string;
  days_logged: number;
  avg_calories: number;
  avg_burned_calories: number | null;
  avg_protein_g: number;
  avg_carbs_g: number;
  avg_fat_g: number;
  avg_water_ml: number;
  total_intake_calories: number | null;
  total_burned_calories: number | null;
  total_deficit_calories: number | null;
  estimated_weight_change_kg: number | null;
  calorie_estimate_source: 'movement_level' | 'weight_trend';
  avg_weight_kg: number | null;
  trend_delta_kg: number | null;
  protein_adherence_pct: number;
}

export interface MonthlyCorrelationBucket {
  month_key: string;
  label: string;
  days_logged: number;
  avg_calories: number;
  avg_protein_g: number;
  avg_carbs_g: number;
  avg_fat_g: number;
  avg_water_ml: number;
  protein_adherence_pct: number;
  weigh_in_count: number;
  start_weight_kg: number | null;
  end_weight_kg: number | null;
  avg_weight_kg: number | null;
  weight_delta_kg: number | null;
  trend_delta_kg: number | null;
}

export interface ExternalFoodCandidate {
  external_id: string;
  name: string;
  brand: string | null;
  barcode: string | null;
  category: FoodCategory;
  base_unit: 'g' | 'ml';
  calories_per_100: number;
  protein_per_100: number;
  carbs_per_100: number;
  fat_per_100: number;
  fiber_per_100: number;
  servings: FoodServing[];
}
