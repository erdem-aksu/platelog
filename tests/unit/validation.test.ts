import { describe, expect, it } from 'vitest';
import {
  ValidationError,
  createRoutineSchema,
  createWorkoutSchema,
  parseJsonBody,
  updateWorkoutSchema,
} from '../../src/lib/validation';

function jsonRequest(body: unknown): Request {
  return new Request('http://localhost/api/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const validWorkout = {
  profile_id: 'main',
  title: 'Push',
  start_time: '2026-12-01T10:00:00.000Z',
  end_time: '2026-12-01T11:00:00.000Z',
  exercises: [
    {
      exercise_template_id: 'bench',
      notes: null,
      superset_id: null,
      sets: [{ type: 'normal', weight_kg: 40, reps: 8, rpe: null, completed: true }],
    },
  ],
};

describe('createWorkoutSchema', () => {
  it('accepts the payload shape the workout page sends', () => {
    expect(createWorkoutSchema.safeParse(validWorkout).success).toBe(true);
  });

  it('defaults exercises to an empty list', () => {
    const parsed = createWorkoutSchema.parse({ ...validWorkout, exercises: undefined });
    expect(parsed.exercises).toEqual([]);
  });

  it('rejects a missing title, bad dates and non-numeric weights', () => {
    expect(createWorkoutSchema.safeParse({ ...validWorkout, title: '  ' }).success).toBe(false);
    expect(createWorkoutSchema.safeParse({ ...validWorkout, end_time: 'nope' }).success).toBe(false);
    const badWeight = {
      ...validWorkout,
      exercises: [{ exercise_template_id: 'bench', sets: [{ weight_kg: '40' }] }],
    };
    expect(createWorkoutSchema.safeParse(badWeight).success).toBe(false);
  });

  it('rejects unknown set types', () => {
    const bad = {
      ...validWorkout,
      exercises: [{ exercise_template_id: 'bench', sets: [{ type: 'superset' }] }],
    };
    expect(createWorkoutSchema.safeParse(bad).success).toBe(false);
  });
});

describe('updateWorkoutSchema', () => {
  it('allows a calories-only update', () => {
    expect(updateWorkoutSchema.safeParse({ calories_burned: 320 }).success).toBe(true);
    expect(updateWorkoutSchema.safeParse({ calories_burned: null }).success).toBe(true);
  });
});

describe('createRoutineSchema', () => {
  it('requires profile_id and title', () => {
    expect(createRoutineSchema.safeParse({ title: 'A' }).success).toBe(false);
    expect(createRoutineSchema.safeParse({ profile_id: 'main' }).success).toBe(false);
    expect(createRoutineSchema.safeParse({ profile_id: 'main', title: 'A' }).success).toBe(true);
  });
});

describe('parseJsonBody', () => {
  it('returns parsed data on success', async () => {
    const data = await parseJsonBody(jsonRequest({ profile_id: 'main', title: 'A' }), createRoutineSchema);
    expect(data.title).toBe('A');
    expect(data.exercises).toEqual([]);
  });

  it('throws ValidationError for malformed JSON', async () => {
    await expect(parseJsonBody(jsonRequest('{not json'), createRoutineSchema)).rejects.toBeInstanceOf(
      ValidationError
    );
  });

  it('throws ValidationError naming the offending field', async () => {
    await expect(parseJsonBody(jsonRequest({ profile_id: 'main' }), createRoutineSchema)).rejects.toThrow(
      /title/
    );
  });
});
