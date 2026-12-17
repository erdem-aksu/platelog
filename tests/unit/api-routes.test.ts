import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'platelog-api-'));
process.env.GYM_DB_PATH = path.join(testDir, 'gym.db');
process.env.GYM_BACKUP_DIR = path.join(testDir, 'backups');

let queries: typeof import('../../src/lib/queries');
let workoutsRoute: typeof import('../../src/app/api/workouts/route');
let workoutRoute: typeof import('../../src/app/api/workouts/[id]/route');
let routinesRoute: typeof import('../../src/app/api/routines/route');
let backupRoute: typeof import('../../src/app/api/backup/route');

let profileId: string;
let exerciseId: string;

function json(method: string, body: unknown): Request {
  return new Request('http://localhost/api/test', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function workoutPayload(overrides: Record<string, unknown> = {}) {
  return {
    profile_id: profileId,
    title: 'Push day',
    start_time: '2026-12-01T10:00:00.000Z',
    end_time: '2026-12-01T10:50:00.000Z',
    exercises: [
      {
        exercise_template_id: exerciseId,
        notes: null,
        superset_id: null,
        sets: [
          { type: 'normal', weight_kg: 40, reps: 8, completed: true },
          { type: 'normal', weight_kg: 40, reps: 7, completed: true },
        ],
      },
    ],
    ...overrides,
  };
}

beforeAll(async () => {
  queries = await import('../../src/lib/queries');
  workoutsRoute = await import('../../src/app/api/workouts/route');
  workoutRoute = await import('../../src/app/api/workouts/[id]/route');
  routinesRoute = await import('../../src/app/api/routines/route');
  backupRoute = await import('../../src/app/api/backup/route');

  profileId = queries.createProfile({ name: 'Route Tester' }).id;
  exerciseId = queries.createExercise({ title: 'Route test bench' }).id;
});

afterAll(() => {
  if (globalThis.__gymDb) {
    globalThis.__gymDb.close();
    globalThis.__gymDb = undefined;
  }
  fs.rmSync(testDir, { recursive: true, force: true });
});

describe('POST /api/workouts', () => {
  it('creates a workout and returns 201', async () => {
    const res = await workoutsRoute.POST(json('POST', workoutPayload()));
    expect(res.status).toBe(201);
    const { workout } = await res.json();
    expect(workout.title).toBe('Push day');
    expect(workout.exercises[0].sets).toHaveLength(2);
  });

  it('returns 400 (not 500) for invalid bodies', async () => {
    const cases: unknown[] = [
      '{not json',
      workoutPayload({ title: '' }),
      workoutPayload({ end_time: 'tomorrow' }),
      workoutPayload({ exercises: 'nope' }),
      workoutPayload({
        exercises: [{ exercise_template_id: exerciseId, sets: [{ weight_kg: 'heavy' }] }],
      }),
    ];
    for (const body of cases) {
      const res = await workoutsRoute.POST(json('POST', body));
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect((await res.json()).error).toEqual(expect.any(String));
    }
  });
});

describe('PUT/DELETE /api/workouts/[id]', () => {
  it('updates calories, then deletes the workout', async () => {
    const created = await (await workoutsRoute.POST(json('POST', workoutPayload()))).json();
    const id: string = created.workout.id;
    const ctx = { params: Promise.resolve({ id }) };

    const put = await workoutRoute.PUT(json('PUT', { calories_burned: 321 }), ctx);
    expect(put.status).toBe(200);
    expect((await put.json()).workout.calories_burned).toBe(321);

    const bad = await workoutRoute.PUT(json('PUT', { start_time: 'later' }), ctx);
    expect(bad.status).toBe(400);

    const del = await workoutRoute.DELETE(new Request('http://localhost'), ctx);
    expect(del.status).toBe(200);
    const again = await workoutRoute.DELETE(new Request('http://localhost'), ctx);
    expect(again.status).toBe(404);
  });
});

describe('POST /api/routines', () => {
  it('validates required fields and creates a routine', async () => {
    const missing = await routinesRoute.POST(json('POST', { profile_id: profileId }));
    expect(missing.status).toBe(400);

    const ok = await routinesRoute.POST(
      json('POST', {
        profile_id: profileId,
        title: 'Pull',
        exercises: [
          {
            exercise_template_id: exerciseId,
            rest_seconds: 90,
            sets: [{ type: 'normal', weight_kg: 30, rep_range_start: 8, rep_range_end: 12 }],
          },
        ],
      })
    );
    expect(ok.status).toBe(201);
    const { routine } = await ok.json();
    expect(routine.exercises[0].sets[0]).toMatchObject({ rep_range_start: 8, rep_range_end: 12 });
  });
});

describe('backup round trip', () => {
  it('restores deleted routines and workouts from an exported JSON backup', async () => {
    const routine = queries.createRoutine({
      profile_id: profileId,
      title: 'Backup routine',
      weekdays: [4, 2],
      exercises: [
        {
          exercise_template_id: exerciseId,
          rest_seconds: 75,
          sets: [{ type: 'normal', weight_kg: 20, reps: 10 }],
        },
      ],
    });
    const created = await (
      await workoutsRoute.POST(json('POST', workoutPayload({ title: 'Backup workout' })))
    ).json();
    const workoutId: string = created.workout.id;

    const exportRes = await backupRoute.GET(new Request('http://localhost/api/backup'));
    expect(exportRes.status).toBe(200);
    const exported = JSON.parse(await exportRes.text());
    expect(exported.routines.some((r: { id: string }) => r.id === routine.id)).toBe(true);

    queries.deleteRoutine(routine.id);
    queries.deleteWorkout(workoutId);
    expect(queries.getRoutine(routine.id)).toBeNull();
    expect(queries.getWorkout(workoutId)).toBeNull();

    const importRes = await backupRoute.POST(json('POST', exported));
    expect(importRes.status).toBe(200);
    expect((await importRes.json()).ok).toBe(true);

    const restoredRoutine = queries.getRoutine(routine.id);
    expect(restoredRoutine?.title).toBe('Backup routine');
    expect(restoredRoutine?.weekdays).toEqual([2, 4]);
    expect(restoredRoutine?.exercises[0]).toMatchObject({ rest_seconds: 75 });
    expect(restoredRoutine?.exercises[0].sets[0]).toMatchObject({ weight_kg: 20, reps: 10 });

    const restoredWorkout = queries.getWorkout(workoutId);
    expect(restoredWorkout?.title).toBe('Backup workout');
    expect(restoredWorkout?.exercises[0].sets).toHaveLength(2);
  });

  it('rejects a body with no recognisable backup data', async () => {
    const res = await backupRoute.POST(json('POST', { hello: 'world' }));
    expect(res.status).toBe(400);
  });
});
