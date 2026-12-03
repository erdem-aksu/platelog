PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  avatar_color TEXT NOT NULL DEFAULT '#3b82f6',
  theme TEXT NOT NULL DEFAULT 'light',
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
  local_image TEXT,
  video_url TEXT,
  local_video TEXT,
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
