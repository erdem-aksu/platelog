import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getLocalDateKey } from './nutrition';
import {
  addNutritionLog,
  findFoodByBarcode,
  getDailyNutrition,
  getNutritionMonthlyCorrelation,
  getNutritionWeeklyCorrelation,
  listBodyMeasurements,
  searchFoods,
  upsertBodyMeasurement,
} from './nutrition-queries';
import {
  auditProgression,
  createRoutine,
  deleteRoutine,
  getProfiles,
  getRoutine,
  listExercises,
  listRoutines,
  listWorkouts,
  resolveProfileId,
  updateExercise,
  updateRoutine,
} from './queries';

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

const RoutineExerciseSchema = z.object({
  exercise_template_id: z.string(),
  notes: z.string().nullable().optional(),
  rest_seconds: z.number().int().default(60),
  superset_id: z.number().int().nullable().optional(),
  sets: z.array(SetSchema),
});

export function createPlateLogMcpServer(): McpServer {
  const server = new McpServer({
    name: 'platelog',
    version: '1.0.0',
  });

  // 1. list_profiles
  server.tool(
    'list_profiles',
    'Tüm sporcu profillerini, kayıtlı plaka, bar, istasyon ve beslenme hedeflerini listeler.',
    {},
    async () => {
      return jsonText({ profiles: getProfiles() });
    }
  );

  // 2. list_routines
  server.tool(
    'list_routines',
    'Rutinleri listeler. profile_id verilirse yalnızca o profile ait rutinleri döner.',
    {
      profile_id: z.string().optional(),
      include_exercises: z.boolean().optional().default(false),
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
        exercise_count: r.exercises.length,
        updated_at: r.updated_at,
      }));
      return jsonText({ routines: summaries });
    }
  );

  // 3. get_routine
  server.tool(
    'get_routine',
    'Belirli bir rutinin tüm egzersizlerini, plaka notlarını ve setlerini getirir.',
    { routine_id: z.string() },
    async ({ routine_id }) => {
      const routine = getRoutine(routine_id);
      if (!routine) return jsonText({ error: 'Rutin bulunamadı.' });
      return jsonText({ routine });
    }
  );

  // 4. create_routine
  server.tool(
    'create_routine',
    'Belirtilen profil için yeni bir antrenman rutini oluşturur.',
    {
      profile_id: z.string().optional(),
      title: z.string(),
      notes: z.string().nullable().optional(),
      exercises: z.array(RoutineExerciseSchema),
    },
    async ({ profile_id, title, notes, exercises }) => {
      const pid = resolveProfileId(profile_id);
      const routine = createRoutine({
        profile_id: pid,
        title,
        notes: notes ?? null,
        exercises,
      });
      return jsonText({ routine });
    }
  );

  // 5. update_routine
  server.tool(
    'update_routine',
    'Mevcut bir rutinin başlığını, notlarını veya egzersiz/set/ağırlık/plaka notu listesini günceller.',
    {
      routine_id: z.string(),
      title: z.string().optional(),
      notes: z.string().nullable().optional(),
      exercises: z.array(RoutineExerciseSchema).optional(),
    },
    async ({ routine_id, title, notes, exercises }) => {
      const routine = updateRoutine(routine_id, { title, notes, exercises });
      if (!routine) return jsonText({ error: 'Rutin bulunamadı.' });
      return jsonText({ routine });
    }
  );

  // 6. delete_routine
  server.tool(
    'delete_routine',
    'Belirtilen rutini veritabanından siler.',
    { routine_id: z.string() },
    async ({ routine_id }) => {
      const ok = deleteRoutine(routine_id);
      if (!ok) return jsonText({ error: 'Rutin bulunamadı.' });
      return jsonText({ deleted: true, routine_id });
    }
  );

  // 7. search_exercises
  server.tool(
    'search_exercises',
    'Egzersiz kütüphanesinde başlık, kas grubu (birincil/ikincil) veya ekipmana göre arama yapar.',
    {
      query: z.string().optional(),
      muscle: z.string().optional(),
      equipment: z.string().optional(),
      limit: z.number().int().min(1).max(100).default(25),
    },
    async ({ query, muscle, equipment, limit }) => {
      const exercises = listExercises({
        q: query,
        muscle,
        equipment,
        includeArchived: false,
        limit,
      });
      return jsonText({ exercises });
    }
  );

  // 8. update_exercise_instructions
  server.tool(
    'update_exercise_instructions',
    'Bir egzersizin kısa açıklamasını ve adım adım yapılış talimatlarını günceller.',
    {
      exercise_id: z.string(),
      description: z.string().nullable().optional(),
      instructions: z.array(z.string()).optional(),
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
  server.tool(
    'get_recent_workouts',
    'Belirli bir profile ait son tamamlanan antrenman kayıtlarını döner.',
    {
      profile_id: z.string().optional(),
      limit: z.number().int().min(1).max(50).default(10),
    },
    async ({ profile_id, limit }) => {
      const resolvedId = resolveProfileId(profile_id);
      const { workouts } = listWorkouts(resolvedId, limit, 0);
      return jsonText({ profile_id: resolvedId, workouts });
    }
  );

  // 10. audit_progression
  server.tool(
    'audit_progression',
    'Son antrenmanları rutin hedefleriyle karşılaştırarak plaka/istasyon uyumlu kilo artışı, düşüş ve tekrar tavanı denetimi yapar.',
    {
      profile_id: z.string().optional(),
    },
    async ({ profile_id }) => {
      const resolvedId = resolveProfileId(profile_id);
      const items = auditProgression(resolvedId);
      return jsonText({ profile_id: resolvedId, items });
    }
  );

  // 11. get_weight_history
  server.tool(
    'get_weight_history',
    'Profilin kilo ve vücut ölçümü geçmişini ve 7 günlük hareketli ortalama trendini döner.',
    {
      profile_id: z.string().optional(),
      days: z.number().int().min(1).max(3650).optional(),
      limit: z.number().int().min(1).max(365).default(30),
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
  server.tool(
    'log_weight',
    'Belirtilen profil ve tarih (varsayılan bugün) için kilo / tartı kaydı ekler veya günceller.',
    {
      profile_id: z.string().optional(),
      weight_kg: z.number().min(20).max(350),
      date_key: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      body_fat_pct: z.number().nullable().optional(),
      waist_cm: z.number().nullable().optional(),
      notes: z.string().nullable().optional(),
    },
    async ({ profile_id, weight_kg, date_key, body_fat_pct, waist_cm, notes }) => {
      const resolvedId = resolveProfileId(profile_id);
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
  server.tool(
    'search_foods',
    'Yerel besin ve tarif kütüphanesinde Türkçe karakter duyarsız veya barkoda göre arama yapar.',
    {
      query: z.string().optional(),
      category: z.string().optional(),
      barcode: z.string().optional(),
      limit: z.number().int().min(1).max(100).default(25),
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

  // 14. get_daily_nutrition
  server.tool(
    'get_daily_nutrition',
    'Belirtilen tarih ve profil için günlük kalori, makro toplamları, öğün kayıtları ve su tüketimini döner.',
    {
      profile_id: z.string().optional(),
      date_key: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    },
    async ({ profile_id, date_key }) => {
      const resolvedId = resolveProfileId(profile_id);
      const daily = getDailyNutrition(resolvedId, date_key || getLocalDateKey());
      return jsonText({ profile_id: resolvedId, ...daily });
    }
  );

  // 15. log_food_entry
  server.tool(
    'log_food_entry',
    'Öğüne besin ekler. food_id verilirse gram/porsiyona göre makroları otomatik hesaplar; food_id yoksa doğrudan verilen kalori ve makrolarla hızlı giriş yapar.',
    {
      profile_id: z.string().optional(),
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
    async (args) => {
      const resolvedId = resolveProfileId(args.profile_id);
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

  // 16. get_nutrition_summary
  server.tool(
    'get_nutrition_summary',
    'Son haftalara ait ortalama kalori, protein uyumu, su tüketimi ve kilo trend değişim özetini döner.',
    {
      profile_id: z.string().optional(),
      weeks: z.number().int().min(1).max(12).default(4),
    },
    async ({ profile_id, weeks }) => {
      const resolvedId = resolveProfileId(profile_id);
      const summary = getNutritionWeeklyCorrelation(resolvedId, weeks);
      const months = getNutritionMonthlyCorrelation(resolvedId, 6);
      return jsonText({ profile_id: resolvedId, weeks: summary, months });
    }
  );

  return server;
}
