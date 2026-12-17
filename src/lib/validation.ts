import { z } from 'zod';
import { t } from './i18n';

/** Validation failure that is returned to the client as a 400. */
export class ValidationError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

const num = z.number().finite();
const nullableNum = num.nullable().optional();
const nullableText = z.string().nullable().optional();
const setType = z.enum(['normal', 'warmup', 'dropset', 'failure']);

export const workoutSetSchema = z.object({
  type: setType.optional(),
  weight_kg: nullableNum,
  reps: nullableNum,
  duration_seconds: nullableNum,
  distance_meters: nullableNum,
  rpe: nullableNum,
  custom_metric: nullableNum,
  completed: z.boolean().optional(),
});

export const workoutExerciseSchema = z.object({
  exercise_template_id: z.string().min(1),
  title: z.string().optional(),
  notes: nullableText,
  superset_id: nullableNum,
  sets: z.array(workoutSetSchema).default([]),
});

export const routineSetSchema = z.object({
  type: setType.optional(),
  weight_kg: nullableNum,
  reps: nullableNum,
  rep_range_start: nullableNum,
  rep_range_end: nullableNum,
  duration_seconds: nullableNum,
  distance_meters: nullableNum,
  custom_metric: nullableNum,
});

export const routineExerciseSchema = z.object({
  exercise_template_id: z.string().min(1),
  notes: nullableText,
  rest_seconds: num.optional(),
  superset_id: nullableNum,
  sets: z.array(routineSetSchema).default([]),
});

const isoDate = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), { error: () => t('Geçersiz tarih.') });

export const createWorkoutSchema = z.object({
  id: z.string().optional(),
  profile_id: z.string().min(1),
  routine_id: z.string().nullable().optional(),
  title: z.string().trim().min(1),
  description: nullableText,
  calories_burned: nullableNum,
  start_time: isoDate,
  end_time: isoDate,
  exercises: z.array(workoutExerciseSchema).default([]),
  updateRoutine: z.boolean().optional(),
  routineExercises: z.array(routineExerciseSchema).optional(),
});

export const updateWorkoutSchema = z.object({
  title: z.string().trim().min(1).optional(),
  description: nullableText,
  calories_burned: nullableNum,
  start_time: isoDate.optional(),
  end_time: isoDate.optional(),
  exercises: z.array(workoutExerciseSchema).optional(),
});

/** 0 = Sunday … 6 = Saturday, like Date.getDay(). */
export const weekdaysSchema = z.array(z.number().int().min(0).max(6)).max(7);

export const createRoutineSchema = z.object({
  id: z.string().optional(),
  profile_id: z.string().min(1),
  title: z.string().trim().min(1),
  notes: nullableText,
  weekdays: weekdaysSchema.optional(),
  exercises: z.array(routineExerciseSchema).default([]),
});

export const updateRoutineSchema = z.object({
  title: z.string().trim().min(1).optional(),
  notes: nullableText,
  sort_order: num.optional(),
  weekdays: weekdaysSchema.optional(),
  exercises: z.array(routineExerciseSchema).optional(),
});

/** Turns a Zod error into a single readable line (first issue only). */
export function formatZodError(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return t('Geçersiz istek gövdesi.');
  const where = issue.path.length ? issue.path.join('.') : t('gövde');
  return t('Geçersiz alan ({where}): {message}', { where, message: issue.message });
}

/** Validates an already parsed body; throws ValidationError on failure. */
export function assertValid<S extends z.ZodType>(schema: S, raw: unknown): z.output<S> {
  const result = schema.safeParse(raw);
  if (!result.success) throw new ValidationError(formatZodError(result.error));
  return result.data;
}

/** Reads the request body as JSON and validates it; throws ValidationError on failure. */
export async function parseJsonBody<S extends z.ZodType>(req: Request, schema: S): Promise<z.output<S>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ValidationError(t('İstek gövdesi geçerli bir JSON değil.'));
  }
  return assertValid(schema, raw);
}
