import { estimateWorkoutCalories, getLocalDateKey } from '../nutrition';
import type { Migration } from './types';

function findWeightForDate(
  weightsByProfile: Map<string, Array<{ date_key: string; weight_kg: number }>>,
  profileId: string,
  dateKey: string
): number | null {
  const list = weightsByProfile.get(profileId);
  if (!list || list.length === 0) return null;

  let matched: number | null = null;
  for (const measurement of list) {
    if (measurement.date_key <= dateKey) {
      matched = measurement.weight_kg;
    } else {
      break;
    }
  }
  return matched ?? list[0].weight_kg;
}

export const backfillWorkoutCaloriesMigration: Migration = {
  id: '20261203_001_backfill_workout_calories',
  description:
    'Estimate calories for older workouts from duration, exercise type, and the closest available body weight.',
  up: (db) => {
    const workouts = db
      .prepare(
        'SELECT id, profile_id, start_time, end_time FROM workouts WHERE calories_burned IS NULL'
      )
      .all();
    if (workouts.length === 0) return;

    const measurementRows = db
      .prepare(
        'SELECT profile_id, date_key, weight_kg FROM body_measurements ORDER BY date_key ASC, id ASC'
      )
      .all();
    const weightsByProfile = new Map<
      string,
      Array<{ date_key: string; weight_kg: number }>
    >();
    for (const row of measurementRows) {
      const profileId = String(row.profile_id);
      let list = weightsByProfile.get(profileId);
      if (!list) {
        list = [];
        weightsByProfile.set(profileId, list);
      }
      list.push({
        date_key: String(row.date_key),
        weight_kg: Number(row.weight_kg),
      });
    }

    const exerciseStmt = db.prepare(
      `SELECT we.id AS workout_exercise_id, et.type AS exercise_type,
              et.primary_muscle_group AS muscle_group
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
      'UPDATE workouts SET calories_burned = ? WHERE id = ? AND calories_burned IS NULL'
    );

    for (const workout of workouts) {
      const workoutId = String(workout.id);
      const profileId = String(workout.profile_id);
      const startMs = new Date(String(workout.start_time)).getTime();
      const endMs = new Date(String(workout.end_time)).getTime();
      const durationMinutes =
        Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs
          ? Math.max(1, Math.round((endMs - startMs) / 60000))
          : 0;
      const dateKey = Number.isFinite(startMs)
        ? getLocalDateKey(new Date(startMs))
        : getLocalDateKey();
      const weightKg = findWeightForDate(weightsByProfile, profileId, dateKey);

      const exercises = exerciseStmt.all(workoutId).map((exercise) => ({
        type: exercise.exercise_type ? String(exercise.exercise_type) : undefined,
        primary_muscle_group: exercise.muscle_group
          ? String(exercise.muscle_group)
          : undefined,
        sets: setStmt.all(Number(exercise.workout_exercise_id)).map((set) => ({
          completed: Number(set.completed) === 1,
          duration_seconds:
            set.duration_seconds !== null && set.duration_seconds !== undefined
              ? Number(set.duration_seconds)
              : null,
        })),
      }));

      const estimated = estimateWorkoutCalories({
        durationMinutes,
        weightKg,
        exercises,
      });
      if (estimated > 0) {
        updateStmt.run(estimated, workoutId);
      }
    }
  },
};