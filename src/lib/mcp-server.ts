import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getLocalDateKey, normalizeNutritionGoals } from './nutrition';
import {
  addCalorieBurn,
  addHydration,
  addNutritionLog,
  archiveOrDeleteFood,
  createCustomFood,
  createOrUpdateRecipe,
  deleteBodyMeasurement,
  deleteCalorieBurnEntry,
  deleteHydrationEntry,
  deleteNutritionLog,
  findFoodByBarcode,
  copyNutritionDayOrMeal,
  getDailyCalorieBurns,
  getDailyHydration,
  getDailyNutrition,
  getNutritionMonthlyCorrelation,
  getNutritionWeeklyCorrelation,
  listBodyMeasurements,
  searchFoods,
  upsertCachedExternalFood,
  updateFood,
  updateNutritionLog,
  upsertBodyMeasurement,
} from './nutrition-queries';
import {
  auditProgression,
  createExercise,
  createGym,
  createProfile,
  createRoutine,
  deleteExercise,
  deleteRoutine,
  getExercise,
  getProfiles,
  getRoutine,
  listExercises,
  listGyms,
  listRoutines,
  listWorkouts,
  reorderRoutines,
  resolveProfileId,
  updateGym,
  updateProfile,
  updateExercise,
  updateRoutine,
  updateRoutineExercise,
} from './queries';
import {
  lookupExternalBarcode,
  searchExternalFoods,
} from './openfoodfacts';
import { weekdaysSchema } from './validation';

const WEEKDAYS_HELP =
  'Rutinin planlı antrenman günleri: 0 = Pazar, 1 = Pazartesi … 6 = Cumartesi. Örn. [1, 3]. Boş dizi = sabit gün yok.';

function jsonText(obj: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(obj, null, 2) }],
  };
}

const SetSchema = z.object({
  type: z.enum(['normal', 'warmup', 'dropset', 'failure']).default('normal'),
  weight_kg: z.number().nullable().optional(),
  reps: z.number().int().nullable().optional(),
  rep_range_start: z.number().int().nullable().optional(),
  rep_range_end: z.number().int().nullable().optional(),
  duration_seconds: z.number().int().nullable().optional(),
  distance_meters: z.number().nullable().optional(),
  custom_metric: z.number().nullable().optional(),
});

const ExerciseMediaUrlSchema = z.string().trim().min(1).refine(
  (value) => value.startsWith('/api/uploads/') || /^https?:\/\//i.test(value),
  'Görsel/video adresi http(s) URL veya /api/uploads/... olmalıdır.'
);

const RoutineExerciseSchema = z.object({
  exercise_template_id: z.string(),
  notes: z.string().nullable().optional(),
  rest_seconds: z.number().int().default(60),
  superset_id: z.number().int().nullable().optional(),
  sets: z.array(SetSchema),
});

const RoutineSetPatchSchema = z.object({
  set_id: z.number().int().positive(),
  type: z.enum(['normal', 'warmup', 'dropset', 'failure']).optional(),
  weight_kg: z.number().nullable().optional(),
  reps: z.number().int().nullable().optional(),
  rep_range_start: z.number().int().nullable().optional(),
  rep_range_end: z.number().int().nullable().optional(),
  duration_seconds: z.number().int().nullable().optional(),
  distance_meters: z.number().nullable().optional(),
  custom_metric: z.number().nullable().optional(),
}).refine(
  (patch) => Object.keys(patch).some((key) => key !== 'set_id'),
  'En az bir set alanı güncellenmelidir.'
);

const FoodCategorySchema = z.enum([
  'protein',
  'dairy',
  'grain',
  'fruit',
  'vegetable',
  'fat',
  'legume',
  'meal',
  'drink',
  'snack',
  'other',
]);

const FoodServingSchema = z.object({
  label: z.string().trim().min(1),
  grams: z.number().positive(),
});

const RecipeItemSchema = z.object({
  ingredient_food_id: z.string().nullable().optional(),
  ingredient_name: z.string().trim().min(1),
  serving_label: z.string().optional(),
  serving_qty: z.number().positive().optional(),
  grams: z.number().positive(),
  calories: z.number().min(0),
  protein_g: z.number().min(0),
  carbs_g: z.number().min(0),
  fat_g: z.number().min(0),
  fiber_g: z.number().min(0).optional(),
});

const NutritionGoalsSchema = z.object({
  calorie_target: z.number().min(0),
  protein_g: z.number().min(0),
  carbs_g: z.number().min(0),
  fat_g: z.number().min(0),
  water_ml: z.number().min(0),
  target_weight_kg: z.number().positive().nullable(),
  height_cm: z.number().positive().nullable(),
  birth_year: z.number().int().nullable(),
  sex: z.enum(['male', 'female']),
  activity_level: z.enum(['sedentary', 'light', 'moderate', 'active', 'very_active']),
  daily_movement_level: z
    .enum(['mostly_sitting', 'light', 'moderate', 'high', 'very_high'])
    .optional(),
  goal_mode: z.enum(['cut', 'maintain', 'bulk']),
});

const PlateInventorySchema = z.array(z.object({
  weight_kg: z.number().positive(),
  count: z.number().int().min(0),
  bore: z.enum(['wide', 'narrow']).optional(),
}));

const BarInventorySchema = z.array(z.object({
  id: z.string(),
  name: z.string(),
  bar_weight_kg: z.number().min(0),
  bore: z.enum(['all', 'wide', 'narrow']),
  single_sided: z.boolean().optional(),
  max_load_kg: z.number().positive().nullable().optional(),
  supports_pair: z.boolean().optional(),
}));

const StationPresetsSchema = z.array(z.object({
  id: z.string(),
  name: z.string(),
  bar_id: z.string(),
  quantity: z.number().int().positive(),
  plates_per_side: z.array(z.number().min(0)),
  usage: z.string().nullable().optional(),
}));

function requireProfileId(profileId: string): string {
  const id = profileId.trim();
  if (!getProfiles().some((profile) => profile.id === id)) {
    throw new Error(`Profil bulunamadı: ${id}`);
  }
  return id;
}

export function createPlateLogMcpServer(): McpServer {
  const server = new McpServer({
    name: 'platelog',
    version: '1.0.0',
  });

  // 1. list_profiles
  server.registerTool(
    'list_profiles',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Tüm sporcu profillerini, bağlı oldukları salonu (active_gym_id), aktif ekipman bilgilerini ve beslenme hedeflerini listeler.',
      inputSchema: {},
    },
    async () => {
      return jsonText({ profiles: getProfiles() });
    }
  );

  // 2. list_routines
  server.registerTool(
    'list_routines',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Rutinleri listeler. profile_id verilirse yalnızca o profile ait rutinleri döner.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        include_exercises: z.boolean().optional().default(false),
      },
    },
    async ({ profile_id, include_exercises }) => {
      const routines = listRoutines(profile_id?.trim() || undefined);
      if (include_exercises) {
        return jsonText({ routines });
      }
      const summaries = routines.map((r) => ({
        id: r.id,
        profile_id: r.profile_id,
        title: r.title,
        weekdays: r.weekdays,
        exercise_count: r.exercises.length,
        updated_at: r.updated_at,
      }));
      return jsonText({ routines: summaries });
    }
  );

  // 3. get_routine
  server.registerTool(
    'get_routine',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Belirli bir rutinin tüm egzersizlerini, plaka notlarını ve setlerini getirir.',
      inputSchema: { routine_id: z.string() },
    },
    async ({ routine_id }) => {
      const routine = getRoutine(routine_id);
      if (!routine) return jsonText({ error: 'Rutin bulunamadı.' });
      return jsonText({ routine });
    }
  );

  // 4. create_routine
  server.registerTool(
    'create_routine',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      description: 'Belirtilen profil için yeni bir antrenman rutini oluşturur.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        title: z.string(),
        notes: z.string().nullable().optional(),
        weekdays: weekdaysSchema.optional().describe(WEEKDAYS_HELP),
        exercises: z.array(RoutineExerciseSchema),
      },
    },
    async ({ profile_id, title, notes, weekdays, exercises }) => {
      const pid = requireProfileId(profile_id);
      const routine = createRoutine({
        profile_id: pid,
        title,
        notes: notes ?? null,
        weekdays,
        exercises,
      });
      return jsonText({ routine });
    }
  );

  // 5. update_routine
  server.registerTool(
    'update_routine',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Mevcut bir rutinin başlığını, notlarını, antrenman günlerini veya egzersiz/set/ağırlık/plaka notu listesini günceller.',
      inputSchema: {
        routine_id: z.string(),
        profile_id: z.string().trim().min(1),
        title: z.string().optional(),
        notes: z.string().nullable().optional(),
        weekdays: weekdaysSchema.optional().describe(WEEKDAYS_HELP),
        exercises: z.array(RoutineExerciseSchema).optional(),
      },
    },
    async ({ routine_id, profile_id, title, notes, weekdays, exercises }) => {
      const pid = requireProfileId(profile_id);
      const existing = getRoutine(routine_id);
      if (!existing) return jsonText({ error: 'Rutin bulunamadı.' });
      if (existing.profile_id !== pid) return jsonText({ error: 'Rutin bu profile ait değil.' });
      const routine = updateRoutine(routine_id, { title, notes, weekdays, exercises });
      if (!routine) return jsonText({ error: 'Rutin bulunamadı.' });
      return jsonText({ routine });
    }
  );

  server.registerTool(
    'update_routine_exercise',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description:
        'Bir rutindeki tek bir hareketi ve seçilen set alanlarını kısmi günceller. ID değerlerini get_routine yanıtından al; gönderilmeyen alanlar korunur.',
      inputSchema: {
        routine_id: z.string().trim().min(1),
        profile_id: z.string().trim().min(1),
        routine_exercise_id: z.number().int().positive(),
        notes: z.string().nullable().optional(),
        rest_seconds: z.number().int().min(0).optional(),
        sets: z.array(RoutineSetPatchSchema).min(1).refine(
          (patches) => new Set(patches.map((patch) => patch.set_id)).size === patches.length,
          'Bir sette en fazla bir patch gönderilebilir.'
        ).optional(),
      },
    },
    async ({ routine_id, profile_id, routine_exercise_id, notes, rest_seconds, sets }) => {
      const pid = requireProfileId(profile_id);
      const routine = getRoutine(routine_id);
      if (!routine) return jsonText({ error: 'Rutin bulunamadı.' });
      if (routine.profile_id !== pid) return jsonText({ error: 'Rutin bu profile ait değil.' });
      if (notes === undefined && rest_seconds === undefined && !sets?.length) {
        return jsonText({ error: 'En az bir hareket veya set alanı gönderilmelidir.' });
      }

      const result = updateRoutineExercise(routine_id, routine_exercise_id, {
        notes,
        rest_seconds,
        sets,
      });
      if (!result.ok) {
        const messages = {
          routine_not_found: 'Rutin bulunamadı.',
          exercise_not_found: 'Hareket bu rutinde bulunamadı.',
          set_not_found: 'Set bu harekete ait değil.',
          duplicate_set_id: 'Aynı set birden fazla kez gönderildi.',
          empty_patch: 'En az bir hareket veya set alanı gönderilmelidir.',
        } satisfies Record<typeof result.reason, string>;
        return jsonText({ error: messages[result.reason] });
      }

      const exercise = result.routine.exercises.find((item) => item.id === routine_exercise_id);
      return jsonText({
        routine_id,
        routine_exercise: exercise,
        changed: result.changed,
      });
    }
  );

  // 6. delete_routine
  server.registerTool(
    'delete_routine',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
      description: 'Belirtilen rutini veritabanından siler.',
      inputSchema: {
        routine_id: z.string(),
        profile_id: z.string().trim().min(1),
        confirm: z.literal(true),
      },
    },
    async ({ routine_id, profile_id }) => {
      const pid = requireProfileId(profile_id);
      const existing = getRoutine(routine_id);
      if (!existing) return jsonText({ error: 'Rutin bulunamadı.' });
      if (existing.profile_id !== pid) return jsonText({ error: 'Rutin bu profile ait değil.' });
      const ok = deleteRoutine(routine_id);
      if (!ok) return jsonText({ error: 'Rutin bulunamadı.' });
      return jsonText({ deleted: true, routine_id });
    }
  );

  // 7. search_exercises
  server.registerTool(
    'search_exercises',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Egzersiz kütüphanesinde başlık, kas grubu (birincil/ikincil) veya ekipmana göre arama yapar.',
      inputSchema: {
        query: z.string().optional(),
        muscle: z.string().optional(),
        equipment: z.string().optional(),
        include_archived: z.boolean().default(false),
        limit: z.number().int().min(1).max(100).default(25),
      },
    },
    async ({ query, muscle, equipment, include_archived, limit }) => {
      const exercises = listExercises({
        q: query,
        muscle,
        equipment,
        includeArchived: include_archived,
        limit,
      });
      return jsonText({ exercises });
    }
  );

  // 8. update_exercise_instructions
  server.registerTool(
    'update_exercise_instructions',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Bir egzersizin kısa açıklamasını ve adım adım yapılış talimatlarını günceller.',
      inputSchema: {
        exercise_id: z.string(),
        description: z.string().nullable().optional(),
        instructions: z.array(z.string()).optional(),
      },
    },
    async ({ exercise_id, description, instructions }) => {
      const exercise = updateExercise(exercise_id, {
        ...(description !== undefined ? { description } : {}),
        ...(instructions !== undefined ? { instructions } : {}),
      });
      if (!exercise) return jsonText({ error: 'Egzersiz bulunamadı.' });
      return jsonText({ exercise });
    }
  );

  // 9. get_recent_workouts
  server.registerTool(
    'get_recent_workouts',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Belirli bir profile ait son tamamlanan antrenman kayıtlarını döner.',
      inputSchema: {
        profile_id: z.string().optional(),
        limit: z.number().int().min(1).max(50).default(10),
      },
    },
    async ({ profile_id, limit }) => {
      const resolvedId = resolveProfileId(profile_id);
      const { workouts } = listWorkouts(resolvedId, limit, 0);
      return jsonText({ profile_id: resolvedId, workouts });
    }
  );

  // 10. audit_progression
  server.registerTool(
    'audit_progression',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Son antrenmanları rutin hedefleriyle karşılaştırarak plaka/istasyon uyumlu kilo artışı, düşüş ve tekrar tavanı denetimi yapar.',
      inputSchema: {
        profile_id: z.string().optional(),
      },
    },
    async ({ profile_id }) => {
      const resolvedId = resolveProfileId(profile_id);
      const items = auditProgression(resolvedId);
      return jsonText({ profile_id: resolvedId, items });
    }
  );

  // 11. get_weight_history
  server.registerTool(
    'get_weight_history',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Profilin kilo ve vücut ölçümü geçmişini ve 7 günlük hareketli ortalama trendini döner.',
      inputSchema: {
        profile_id: z.string().optional(),
        days: z.number().int().min(1).max(3650).optional(),
        limit: z.number().int().min(1).max(365).default(30),
      },
    },
    async ({ profile_id, days, limit }) => {
      const resolvedId = resolveProfileId(profile_id);
      const summary = listBodyMeasurements(resolvedId, days);
      return jsonText({
        profile_id: resolvedId,
        latest: summary.latest,
        trend_kg: summary.trend_kg,
        delta_7d_kg: summary.delta_7d_kg,
        delta_30d_kg: summary.delta_30d_kg,
        weekly_rate_kg: summary.weekly_rate_kg,
        remaining_to_target_kg: summary.remaining_to_target_kg,
        estimated_target_date: summary.estimated_target_date,
        measurements: summary.points.slice(-limit).reverse(),
      });
    }
  );

  // 12. log_weight
  server.registerTool(
    'log_weight',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      description: 'Belirtilen profil ve tarih (varsayılan bugün) için kilo / tartı kaydı ekler veya günceller.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        weight_kg: z.number().min(20).max(350),
        date_key: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        body_fat_pct: z.number().nullable().optional(),
        waist_cm: z.number().nullable().optional(),
        notes: z.string().nullable().optional(),
      },
    },
    async ({ profile_id, weight_kg, date_key, body_fat_pct, waist_cm, notes }) => {
      const resolvedId = requireProfileId(profile_id);
      const measurement = upsertBodyMeasurement({
        profile_id: resolvedId,
        weight_kg,
        date_key,
        body_fat_pct,
        waist_cm,
        notes,
      });
      return jsonText({ profile_id: resolvedId, measurement });
    }
  );

  // 13. search_foods
  server.registerTool(
    'search_foods',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Yerel besin ve tarif kütüphanesinde Türkçe karakter duyarsız veya barkoda göre arama yapar.',
      inputSchema: {
        query: z.string().optional(),
        category: z.string().optional(),
        barcode: z.string().optional(),
        limit: z.number().int().min(1).max(100).default(25),
      },
    },
    async ({ query, category, barcode, limit }) => {
      if (barcode?.trim()) {
        const food = findFoodByBarcode(barcode);
        return jsonText({ foods: food ? [food] : [] });
      }
      const foods = searchFoods({
        q: query,
        category,
        includeArchived: false,
        limit,
      });
      return jsonText({ foods });
    }
  );

  // 14. create_custom_food
  server.registerTool(
    'create_custom_food',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      description: 'Besin kütüphanesine özel besin ekler. Besin değerleri 100 g veya 100 ml içindir.',
      inputSchema: {
        name: z.string().trim().min(1),
        brand: z.string().nullable().optional(),
        barcode: z.string().nullable().optional(),
        category: z.enum([
          'protein',
          'dairy',
          'grain',
          'fruit',
          'vegetable',
          'fat',
          'legume',
          'meal',
          'drink',
          'snack',
          'other',
        ]).default('other'),
        base_unit: z.enum(['g', 'ml']).default('g'),
        calories_per_100: z.number().min(0).default(0),
        protein_per_100: z.number().min(0).default(0),
        carbs_per_100: z.number().min(0).default(0),
        fat_per_100: z.number().min(0).default(0),
        fiber_per_100: z.number().min(0).default(0),
        servings: z.array(z.object({
          label: z.string().trim().min(1),
          grams: z.number().positive(),
        })).default([]),
      },
    },
    async (args) => {
      const food = createCustomFood(args);
      return jsonText({ food });
    }
  );

  // 15. get_daily_nutrition
  server.registerTool(
    'get_daily_nutrition',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Belirtilen tarih ve profil için günlük kalori, makro toplamları, öğün kayıtları ve su tüketimini döner. Tarih belirtilmezse bugünü kullanır.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        date_key: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      },
    },
    async ({ profile_id, date_key }) => {
      const resolvedId = resolveProfileId(profile_id);
      const daily = getDailyNutrition(resolvedId, date_key || getLocalDateKey());
      return jsonText({ profile_id: resolvedId, ...daily });
    }
  );

  // 16. log_food_entry
  server.registerTool(
    'log_food_entry',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      description: 'Günlük öğün kaydı ekler; tarih belirtilmezse bugüne kaydeder. food_id verilirse gram/porsiyona göre makroları otomatik hesaplar; food_id yoksa besin adı ve makrolarla hızlı giriş yapar.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        date_key: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).default('breakfast'),
        food_id: z.string().optional(),
        food_name: z.string().optional(),
        grams: z.number().positive().optional(),
        serving_label: z.string().optional(),
        serving_qty: z.number().positive().optional(),
        calories: z.number().min(0).optional(),
        protein_g: z.number().min(0).optional(),
        carbs_g: z.number().min(0).optional(),
        fat_g: z.number().min(0).optional(),
        fiber_g: z.number().min(0).optional(),
        notes: z.string().optional(),
      },
    },
    async (args) => {
      const resolvedId = requireProfileId(args.profile_id);
      const entry = addNutritionLog({
        profile_id: resolvedId,
        date_key: args.date_key,
        meal_type: args.meal_type,
        food_id: args.food_id,
        food_name: args.food_name,
        grams: args.grams,
        serving_label: args.serving_label,
        serving_qty: args.serving_qty,
        calories: args.calories,
        protein_g: args.protein_g,
        carbs_g: args.carbs_g,
        fat_g: args.fat_g,
        fiber_g: args.fiber_g,
        notes: args.notes,
      });
      return jsonText({ profile_id: resolvedId, entry });
    }
  );

  // 17. get_nutrition_summary
  server.registerTool(
    'get_nutrition_summary',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description:
        'Son haftalara ait ortalama kalori/makro, haftalık toplam alınan/harcanan kalori, net kalori açığı (total_deficit_calories; negatif değer açık anlamına gelir), tahmini kilo değişimi, protein uyumu, su tüketimi ve kilo trend değişim özetini döner.',
      inputSchema: {
        profile_id: z.string().optional(),
        weeks: z.number().int().min(1).max(12).default(4),
      },
    },
    async ({ profile_id, weeks }) => {
      const resolvedId = resolveProfileId(profile_id);
      const summary = getNutritionWeeklyCorrelation(resolvedId, weeks);
      const months = getNutritionMonthlyCorrelation(resolvedId, 6);
      return jsonText({ profile_id: resolvedId, weeks: summary, months });
    }
  );

  server.registerTool(
    'get_daily_activity_logs',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Seçilen profil ve tarih için su tüketimini ve manuel kalori yakım kayıtlarını döner.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        date_key: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      },
    },
    async ({ profile_id, date_key }) => {
      const pid = requireProfileId(profile_id);
      const date = date_key || getLocalDateKey();
      return jsonText({
        profile_id: pid,
        date_key: date,
        hydration: getDailyHydration(pid, date),
        calorie_burns: getDailyCalorieBurns(pid, date),
      });
    }
  );

  server.registerTool(
    'log_hydration',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      description: 'Seçilen profile su tüketimi ekler; tarih belirtilmezse bugünü kullanır.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        amount_ml: z.number().int().min(1).max(5000),
        date_key: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      },
    },
    async ({ profile_id, amount_ml, date_key }) => {
      const pid = requireProfileId(profile_id);
      const entry = addHydration({ profile_id: pid, amount_ml, date_key });
      return jsonText({ profile_id: pid, entry });
    }
  );

  server.registerTool(
    'delete_hydration_entry',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
      description: 'Su tüketimi kaydını siler. Kaydın yanlış profile ait olmadığını kontrol edin.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        entry_id: z.number().int().positive(),
        confirm: z.literal(true),
      },
    },
    async ({ profile_id, entry_id }) => {
      const pid = requireProfileId(profile_id);
      const deleted = deleteHydrationEntry(entry_id, pid);
      return jsonText({ profile_id: pid, deleted, entry_id });
    }
  );

  server.registerTool(
    'log_calorie_burn',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      description: 'Seçilen profile manuel aktivite/kalori yakım kaydı ekler; tarih belirtilmezse bugünü kullanır.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        title: z.string().trim().min(1).max(120),
        calories: z.number().int().min(1).max(10000),
        date_key: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        duration_minutes: z.number().int().min(1).max(1440).nullable().optional(),
        notes: z.string().nullable().optional(),
      },
    },
    async ({ profile_id, ...input }) => {
      const pid = requireProfileId(profile_id);
      const entry = addCalorieBurn({ ...input, profile_id: pid });
      return jsonText({ profile_id: pid, entry });
    }
  );

  server.registerTool(
    'delete_calorie_burn_entry',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
      description: 'Manuel aktivite/kalori yakım kaydını siler.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        entry_id: z.number().int().positive(),
        confirm: z.literal(true),
      },
    },
    async ({ profile_id, entry_id }) => {
      const pid = requireProfileId(profile_id);
      const deleted = deleteCalorieBurnEntry(entry_id, pid);
      return jsonText({ profile_id: pid, deleted, entry_id });
    }
  );

  server.registerTool(
    'update_food_entry',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Günlük besin kaydını günceller. grams değiştirilirse besinin makroları otomatik yeniden hesaplanır.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        entry_id: z.number().int().positive(),
        meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).optional(),
        serving_label: z.string().optional(),
        serving_qty: z.number().positive().optional(),
        grams: z.number().positive().optional(),
        calories: z.number().min(0).optional(),
        protein_g: z.number().min(0).optional(),
        carbs_g: z.number().min(0).optional(),
        fat_g: z.number().min(0).optional(),
        fiber_g: z.number().min(0).optional(),
        notes: z.string().nullable().optional(),
      },
    },
    async ({ profile_id, entry_id, ...patch }) => {
      const pid = requireProfileId(profile_id);
      const entry = updateNutritionLog(entry_id, pid, patch);
      if (!entry) return jsonText({ error: 'Besin kaydı bulunamadı.' });
      return jsonText({ profile_id: pid, entry });
    }
  );

  server.registerTool(
    'delete_food_entry',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
      description: 'Günlük besin/öğün kaydını siler.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        entry_id: z.number().int().positive(),
        confirm: z.literal(true),
      },
    },
    async ({ profile_id, entry_id }) => {
      const pid = requireProfileId(profile_id);
      const deleted = deleteNutritionLog(entry_id, pid);
      return jsonText({ profile_id: pid, deleted, entry_id });
    }
  );

  server.registerTool(
    'copy_nutrition_day',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
      description: 'Bir tarihteki tüm öğünleri veya seçilen öğün türünü başka bir tarihe kopyalar.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        from_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        to_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).optional(),
        confirm: z.literal(true),
      },
    },
    async ({ profile_id, ...input }) => {
      const pid = requireProfileId(profile_id);
      const result = copyNutritionDayOrMeal({ ...input, profile_id: pid });
      return jsonText({ profile_id: pid, ...result });
    }
  );

  server.registerTool(
    'delete_body_measurement',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
      description: 'Profilin kilo/vücut ölçümü kaydını siler.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        measurement_id: z.number().int().positive(),
        confirm: z.literal(true),
      },
    },
    async ({ profile_id, measurement_id }) => {
      const pid = requireProfileId(profile_id);
      const deleted = deleteBodyMeasurement(measurement_id, pid);
      return jsonText({ profile_id: pid, deleted, measurement_id });
    }
  );

  server.registerTool(
    'save_recipe',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      description: 'Besin kütüphanesinde yeni bir tarif oluşturur veya recipe_id verilirse mevcut tarifi günceller.',
      inputSchema: {
        recipe_id: z.string().optional(),
        name: z.string().trim().min(1),
        portions: z.number().int().min(1).max(50).optional(),
        category: FoodCategorySchema.default('meal'),
        items: z.array(RecipeItemSchema).min(1),
      },
    },
    async ({ recipe_id, ...input }) => {
      const recipe = createOrUpdateRecipe({ ...input, id: recipe_id });
      return jsonText({ food: recipe });
    }
  );

  server.registerTool(
    'update_food',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Besin veya tarif kütüphanesi kaydını günceller; is_archived=false ile arşivden çıkarabilir.',
      inputSchema: {
        food_id: z.string(),
        name: z.string().trim().min(1).optional(),
        brand: z.string().nullable().optional(),
        barcode: z.string().nullable().optional(),
        category: FoodCategorySchema.optional(),
        base_unit: z.enum(['g', 'ml']).optional(),
        calories_per_100: z.number().min(0).optional(),
        protein_per_100: z.number().min(0).optional(),
        carbs_per_100: z.number().min(0).optional(),
        fat_per_100: z.number().min(0).optional(),
        fiber_per_100: z.number().min(0).optional(),
        servings: z.array(FoodServingSchema).optional(),
        is_archived: z.boolean().optional(),
      },
    },
    async ({ food_id, ...patch }) => {
      const food = updateFood(food_id, patch);
      if (!food) return jsonText({ error: 'Besin bulunamadı.' });
      return jsonText({ food });
    }
  );

  server.registerTool(
    'archive_or_delete_food',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
      description: 'Besini arşivler veya kullanımda değilse siler; kayıtlı öğünlerde/tariflerde kullanılan besinler arşivlenir.',
      inputSchema: {
        food_id: z.string(),
        confirm: z.literal(true),
      },
    },
    async ({ food_id }) => {
      const result = archiveOrDeleteFood(food_id);
      if (result.action === 'not_found') return jsonText({ error: 'Besin bulunamadı.' });
      return jsonText({ food_id, ...result });
    }
  );

  server.registerTool(
    'search_external_foods',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
      description: 'Open Food Facts üzerinden ürün adıyla veya barkodla besin arar. Sorgu harici servise gönderilir.',
      inputSchema: {
        query: z.string().trim().min(2).optional(),
        barcode: z.string().trim().min(1).optional(),
      },
    },
    async ({ query, barcode }) => {
      if (!query && !barcode) {
        return jsonText({ error: 'query veya barcode gereklidir.' });
      }
      if (barcode) {
        const localFood = findFoodByBarcode(barcode);
        if (localFood) return jsonText({ local_food: localFood, candidates: [] });
        const candidate = await lookupExternalBarcode(barcode);
        return jsonText({ local_food: null, candidates: candidate ? [candidate] : [] });
      }
      if (!query) return jsonText({ error: 'query veya barcode gereklidir.' });
      const candidates = await searchExternalFoods(query);
      return jsonText({ local_food: null, candidates });
    }
  );

  server.registerTool(
    'import_external_food',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
      description: 'Open Food Facts arama sonucunda seçilen besini yerel kütüphaneye ekler.',
      inputSchema: {
        candidate: z.object({
          external_id: z.string(),
          name: z.string().trim().min(1),
          brand: z.string().nullable(),
          barcode: z.string().nullable(),
          category: FoodCategorySchema,
          base_unit: z.enum(['g', 'ml']),
          calories_per_100: z.number().min(0),
          protein_per_100: z.number().min(0),
          carbs_per_100: z.number().min(0),
          fat_per_100: z.number().min(0),
          fiber_per_100: z.number().min(0),
          servings: z.array(FoodServingSchema),
        }),
      },
    },
    async ({ candidate }) => {
      const food = upsertCachedExternalFood(candidate);
      return jsonText({ food });
    }
  );

  server.registerTool(
    'create_exercise',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      description: 'Hareket kütüphanesine özel hareket ekler. Görsel/video için URL verilebilir.',
      inputSchema: {
        title: z.string().trim().min(1),
        type: z.string().optional(),
        primary_muscle_group: z.string().optional(),
        secondary_muscle_groups: z.array(z.string()).optional(),
        equipment: z.string().optional(),
        description: z.string().nullable().optional(),
        instructions: z.array(z.string()).optional(),
        thumbnail_url: ExerciseMediaUrlSchema.nullable().optional(),
        video_url: ExerciseMediaUrlSchema.nullable().optional(),
      },
    },
    async (input) => {
      const exercise = createExercise(input);
      return jsonText({ exercise });
    }
  );

  server.registerTool(
    'update_exercise',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Hareket bilgisini veya görsel/video URL’lerini günceller; is_archived ile arşivleyip arşivden çıkarabilir.',
      inputSchema: {
        exercise_id: z.string(),
        title: z.string().trim().min(1).optional(),
        type: z.string().optional(),
        primary_muscle_group: z.string().optional(),
        secondary_muscle_groups: z.array(z.string()).optional(),
        equipment: z.string().optional(),
        description: z.string().nullable().optional(),
        instructions: z.array(z.string()).optional(),
        thumbnail_url: ExerciseMediaUrlSchema.nullable().optional(),
        video_url: ExerciseMediaUrlSchema.nullable().optional(),
        is_archived: z.boolean().optional(),
      },
    },
    async ({ exercise_id, ...patch }) => {
      const exercise = updateExercise(exercise_id, patch);
      if (!exercise) return jsonText({ error: 'Hareket bulunamadı.' });
      return jsonText({ exercise });
    }
  );

  server.registerTool(
    'delete_custom_exercise',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
      description: 'Kullanılmayan özel hareketi siler. Rutinde/geçmiş antrenmanda kullanılan hareketler silinemez.',
      inputSchema: {
        exercise_id: z.string(),
        confirm: z.literal(true),
      },
    },
    async ({ exercise_id }) => {
      const exercise = getExercise(exercise_id);
      if (!exercise) return jsonText({ error: 'Hareket bulunamadı.' });
      const deleted = deleteExercise(exercise_id);
      return jsonText({ deleted, exercise_id });
    }
  );

  server.registerTool(
    'list_gyms',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Paylaşımlı salonları/ekipman alanlarını, plaka, bar, sabit istasyon ve hazır dambıl ayarlarıyla listeler.',
      inputSchema: {},
    },
    async () => {
      return jsonText({ gyms: listGyms() });
    }
  );

  server.registerTool(
    'create_gym',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      description: 'Yeni paylaşımlı salon/ekipman alanı oluşturur. preset="commercial" ile 20 kg olimpik bar ve hazır dambıl şablonu seçilebilir veya copy_from_gym_id ile mevcut bir salonun ekipmanı kopyalanabilir; profile_id verilirse o profil için aktif hale getirir.',
      inputSchema: {
        name: z.string().trim().min(1),
        preset: z.enum(['home', 'commercial']).optional(),
        copy_from_gym_id: z.string().trim().min(1).optional(),
        plate_inventory: PlateInventorySchema.optional(),
        bar_inventory: BarInventorySchema.optional(),
        station_presets: StationPresetsSchema.optional(),
        fixed_dumbbells: z.boolean().optional(),
        profile_id: z.string().trim().min(1).optional(),
      },
    },
    async ({ profile_id, ...input }) => {
      const pid = profile_id ? requireProfileId(profile_id) : undefined;
      const gym = createGym(input);
      if (pid) {
        updateProfile(pid, { active_gym_id: gym.id });
      }
      return jsonText({ gym, activated_for_profile_id: pid ?? null });
    }
  );

  server.registerTool(
    'update_gym',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Paylaşımlı bir salonun adını, plaka/bar envanterini, sabit istasyonlarını veya hazır dambıl ayarını günceller.',
      inputSchema: {
        gym_id: z.string().trim().min(1),
        name: z.string().trim().min(1).optional(),
        plate_inventory: PlateInventorySchema.optional(),
        bar_inventory: BarInventorySchema.optional(),
        station_presets: StationPresetsSchema.optional(),
        fixed_dumbbells: z.boolean().optional(),
      },
    },
    async ({ gym_id, ...patch }) => {
      const gym = updateGym(gym_id, patch);
      if (!gym) return jsonText({ error: 'Salon bulunamadı.' });
      return jsonText({ gym });
    }
  );

  server.registerTool(
    'create_profile',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      description: 'Yeni sporcu profili oluşturur. active_gym_id belirtilmezse varsayılan salonu paylaşır; salon ekipmanı için create_gym/update_gym kullanılır.',
      inputSchema: {
        name: z.string().trim().min(1),
        avatar_color: z.string().optional(),
        theme: z.enum(['light', 'dark']).optional(),
        active_gym_id: z.string().trim().min(1).optional(),
        nutrition_goals: NutritionGoalsSchema.optional(),
      },
    },
    async (input) => {
      const profile = createProfile({
        ...input,
        nutrition_goals: input.nutrition_goals
          ? normalizeNutritionGoals(input.nutrition_goals)
          : undefined,
      });
      return jsonText({ profile });
    }
  );

  server.registerTool(
    'update_profile',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Profil adını, temasını, aktif salonunu (active_gym_id) veya beslenme hedeflerini günceller. Plaka, bar ve istasyon düzenlemeleri için update_gym kullanın.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        name: z.string().trim().min(1).optional(),
        avatar_color: z.string().optional(),
        theme: z.enum(['light', 'dark']).optional(),
        active_gym_id: z.string().trim().min(1).optional(),
        nutrition_goals: NutritionGoalsSchema.optional(),
      },
    },
    async ({ profile_id, ...patch }) => {
      const pid = requireProfileId(profile_id);
      const currentGoals = patch.nutrition_goals
        ? getProfiles().find((item) => item.id === pid)?.nutrition_goals
        : undefined;
      const nutritionGoals = patch.nutrition_goals
        ? normalizeNutritionGoals({
            ...patch.nutrition_goals,
            daily_movement_level:
              patch.nutrition_goals.daily_movement_level ??
              currentGoals?.daily_movement_level ??
              'mostly_sitting',
          })
        : undefined;
      const profile = updateProfile(pid, { ...patch, nutrition_goals: nutritionGoals });
      if (!profile) return jsonText({ error: 'Profil bulunamadı.' });
      return jsonText({ profile });
    }
  );

  server.registerTool(
    'reorder_routines',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      description: 'Seçilen profile ait rutinlerin sıralamasını verilen ID listesine göre değiştirir.',
      inputSchema: {
        profile_id: z.string().trim().min(1),
        routine_ids: z.array(z.string()).min(1),
      },
    },
    async ({ profile_id, routine_ids }) => {
      const pid = requireProfileId(profile_id);
      const routines = reorderRoutines(pid, routine_ids);
      return jsonText({ profile_id: pid, routines });
    }
  );

  return server;
}
