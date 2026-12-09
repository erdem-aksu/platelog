import { estimateWorkoutCalories, getLocalDateKey } from '../nutrition';
import type { Migration } from './types';

type ExerciseInput = {
  type?: string;
  primary_muscle_group?: string;
  sets: Array<{ completed?: boolean; duration_seconds?: number | null }>;
};

function clampWeightKg(value: unknown): number {
  const n = Number(value ?? 75);
  if (!Number.isFinite(n)) return 75;
  return Math.min(250, Math.max(35, n));
}

// Previous gross estimator (strength cap 6.0 MET, cardio 7.0 MET, resting
// share included). Used only to recognize auto-estimated historical rows.
function estimateOldWorkoutCalories(params: {
  durationMinutes: number;
  weightKg?: number | null;
  exercises?: ExerciseInput[];
}): number {
  const weight = clampWeightKg(params.weightKg ?? 75);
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
  const strengthMet = Math.min(6.0, 4.3 + Math.min(1.7, setsPerMin * 3.5));
  const met = strengthMet * (1 - cardioShare) + 7.0 * cardioShare;

  return Math.min(5000, Math.max(0, Math.round(met * weight * (durationMin / 60))));
}

function findWeightForDate(
  weightsByProfile: Map<string, Array<{ date_key: string; weight_kg: number }>>,
  profileId: string,
  dateKey: string
): number | null {
  const list = weightsByProfile.get(profileId);
  if (!list || list.length === 0) return null;

  let matched: number | null = null;
  for (const m of list) {
    if (m.date_key <= dateKey) {
      matched = m.weight_kg;
    } else {
      break;
    }
  }
  return matched ?? list[0].weight_kg;
}

export const netWorkoutCaloriesMigration: Migration = {
  id: '20261209_001_backfill_net_workout_calories',
  description:
    'Rewrites workouts whose stored calories exactly match the previous gross estimate using the net (active) formula; manually adjusted values are left untouched.',
  up: (db) => {
    const workouts = db
      .prepare(
        'SELECT id, profile_id, start_time, end_time, calories_burned FROM workouts WHERE calories_burned IS NOT NULL'
      )
      .all();
    if (workouts.length === 0) return;

    const measRows = db
      .prepare(
        'SELECT profile_id, date_key, weight_kg FROM body_measurements ORDER BY date_key ASC, id ASC'
      )
      .all();
    const weightsByProfile = new Map<
      string,
      Array<{ date_key: string; weight_kg: number }>
    >();
    for (const r of measRows) {
      const pid = String(r.profile_id);
      let list = weightsByProfile.get(pid);
      if (!list) {
        list = [];
        weightsByProfile.set(pid, list);
      }
      list.push({
        date_key: String(r.date_key),
        weight_kg: Number(r.weight_kg),
      });
    }

    const exStmt = db.prepare(
      `SELECT we.id AS we_id, et.type AS ex_type, et.primary_muscle_group AS muscle
       FROM workout_exercises we
       LEFT JOIN exercise_templates et ON et.id = we.exercise_template_id
       WHERE we.workout_id = ?
       ORDER BY we.sort_order ASC, we.id ASC`
    );
    const setStmt = db.prepare(
      `SELECT completed, duration_seconds
       FROM workout_sets
       WHERE workout_exercise_id = ?`
    );
    const updateStmt = db.prepare(
      'UPDATE workouts SET calories_burned = ? WHERE id = ? AND calories_burned = ?'
    );

    for (const w of workouts) {
      const workoutId = String(w.id);
      const profileId = String(w.profile_id);
      const stored = Number(w.calories_burned);
      const startMs = new Date(String(w.start_time)).getTime();
      const endMs = new Date(String(w.end_time)).getTime();
      const durationMinutes =
        Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs
          ? Math.max(1, Math.round((endMs - startMs) / 60000))
          : 0;
      const dateKey = Number.isFinite(startMs)
        ? getLocalDateKey(new Date(startMs))
        : getLocalDateKey();
      const weightKg = findWeightForDate(weightsByProfile, profileId, dateKey);

      const exRows = exStmt.all(workoutId);
      const exercises: ExerciseInput[] = exRows.map((ex) => {
        const setRows = setStmt.all(Number(ex.we_id));
        return {
          type: ex.ex_type ? String(ex.ex_type) : undefined,
          primary_muscle_group: ex.muscle ? String(ex.muscle) : undefined,
          sets: setRows.map((s) => ({
            completed: Number(s.completed) === 1,
            duration_seconds:
              s.duration_seconds !== null && s.duration_seconds !== undefined
                ? Number(s.duration_seconds)
                : null,
          })),
        };
      });

      const oldEstimated = estimateOldWorkoutCalories({
        durationMinutes,
        weightKg,
        exercises,
      });
      // Only rewrite rows whose stored value is exactly the old auto-estimate;
      // manually adjusted values are left untouched.
      if (oldEstimated > 0 && stored === oldEstimated) {
        const next = estimateWorkoutCalories({
          durationMinutes,
          weightKg,
          exercises,
        });
        if (next > 0 && next !== oldEstimated) {
          updateStmt.run(next, workoutId, stored);
        }
      }
    }
  },
};
