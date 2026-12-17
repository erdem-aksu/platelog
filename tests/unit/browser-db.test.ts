import { beforeEach, describe, expect, it } from 'vitest';
import { handleBrowserApi, resetBrowserDbToClean } from '../../src/lib/browser-db';
import { calculateBmr } from '../../src/lib/nutrition';

async function requestJson(path: string, method = 'GET', body?: unknown) {
  const response = await handleBrowserApi(path, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { response, data: await response.json() };
}

describe('browser routine version history', () => {
  beforeEach(async () => {
    await resetBrowserDbToClean();
  });

  it('records, restores, and backs up routine versions', async () => {
    const { data: profileData } = await requestJson('/api/profiles');
    const profileId = profileData.profiles[0].id as string;
    const { data: exercisesData } = await requestJson('/api/exercises?limit=1');
    const exercise = exercisesData.exercises[0] as { id: string; title: string };
    const { data: createdData } = await requestJson('/api/routines', 'POST', {
      profile_id: profileId,
      title: 'Rutin v1',
      exercises: [{
        exercise_template_id: exercise.id,
        rest_seconds: 60,
        sets: [{ type: 'normal', weight_kg: 20, reps: 8 }],
      }],
    });
    const routineId = createdData.routine.id as string;

    await requestJson(`/api/routines/${routineId}`, 'PUT', { title: 'Rutin v2' });
    const { data: versionsData } = await requestJson(`/api/routines/${routineId}/versions`);
    expect(versionsData.versions).toHaveLength(1);
    expect(versionsData.versions[0]).toMatchObject({ version_number: 1, title: 'Rutin v1' });
    const { data: versionData } = await requestJson(
      `/api/routines/${routineId}/versions?version_id=${versionsData.versions[0].id}`
    );
    expect(versionData.version.snapshot.title).toBe('Rutin v1');
    expect(versionData.version.snapshot.exercises[0].title).toBe(exercise.title);

    const { response: restoreResponse } = await requestJson(
      `/api/routines/${routineId}/versions`,
      'POST',
      { version_id: versionsData.versions[0].id }
    );
    expect(restoreResponse.ok).toBe(true);
    const { data: routineData } = await requestJson(`/api/routines/${routineId}`);
    expect(routineData.routine.title).toBe('Rutin v1');

    const { data: backupData } = await requestJson('/api/backup');
    expect(backupData.routineVersions).toHaveLength(2);
  });
});

describe('browser weekly nutrition report', () => {
  beforeEach(async () => {
    await resetBrowserDbToClean();
  });

  it('calculates daily totals and averages over logged days only', async () => {
    const { data: profileData } = await requestJson('/api/profiles');
    const profileId = profileData.profiles[0].id as string;
    await requestJson('/api/nutrition/logs', 'POST', {
      profile_id: profileId,
      date_key: '2026-03-02',
      food_name: 'Monday meal',
      calories: 1200,
      protein_g: 100,
      carbs_g: 100,
      fat_g: 40,
    });
    await requestJson('/api/nutrition/logs', 'POST', {
      profile_id: profileId,
      date_key: '2026-03-04',
      food_name: 'Wednesday meal',
      calories: 1800,
      protein_g: 140,
      carbs_g: 160,
      fat_g: 60,
    });

    const { data: report } = await requestJson(
      `/api/nutrition/report?profileId=${profileId}&date=2026-03-05`
    );

    expect(report.days).toHaveLength(7);
    expect(report.days_logged).toBe(2);
    expect(report.avg_calories).toBe(1500);
    expect(report.avg_protein_g).toBe(120);
    expect(report.avg_carbs_g).toBe(130);
    expect(report.avg_fat_g).toBe(50);
    expect(report.total_intake_calories).toBe(3000);
    expect(report.days[0].movement_calories).toBeGreaterThan(0);
    expect(report.calorie_estimate_source).toBe('movement_level');
    const baseBurn =
      report.days[0].bmr_calories + report.days[0].movement_calories;
    expect(report.total_burned_calories).toBe(2 * baseBurn);
    expect(report.total_deficit_calories).toBe(3000 - 2 * baseBurn);
  });

  it('includes burned calories and deficit', async () => {
    const { data: profileData } = await requestJson('/api/profiles');
    const profileId = profileData.profiles[0].id as string;
    await requestJson('/api/nutrition/logs', 'POST', {
      profile_id: profileId,
      date_key: '2026-03-03',
      food_name: 'Tuesday meal',
      calories: 2000,
    });
    await requestJson('/api/calorie-burns', 'POST', {
      profile_id: profileId,
      date_key: '2026-03-03',
      title: 'Yürüyüş',
      calories: 300,
    });
    await requestJson('/api/workouts', 'POST', {
      profile_id: profileId,
      title: 'Baskın gün',
      calories_burned: 400,
      start_time: '2026-03-04T10:00:00',
      end_time: '2026-03-04T11:00:00',
      exercises: [],
    });

    const { data: report } = await requestJson(
      `/api/nutrition/report?profileId=${profileId}&date=2026-03-05`
    );

    expect(report.days[1]).toMatchObject({ manual_burn_calories: 300 });
    expect(report.days[1].burned_calories).toBe(
      report.days[1].bmr_calories + report.days[1].movement_calories + 300
    );
    expect(report.days[1].net_calories).toBe(2000 - report.days[1].burned_calories);
    expect(report.days[2]).toMatchObject({ workout_calories: 400, net_calories: null });
    expect(report.total_burned_calories).toBe(report.days[1].burned_calories);
    expect(report.total_deficit_calories).toBe(2000 - report.days[1].burned_calories);
    expect(report.estimated_weight_change_kg).toBe(
      Math.round((report.total_deficit_calories / 7700) * 100) / 100 || 0
    );
  });

  it('uses the same 28-day movement calibration as self-hosted mode', async () => {
    const { data: profileData } = await requestJson('/api/profiles');
    const profile = profileData.profiles[0];
    const profileId = profile.id as string;
    const goals = profile.nutrition_goals;
    const dates = Array.from({ length: 28 }, (_, index) => {
      const date = new Date(2026, 1, 2 + index, 12);
      return date.toISOString().slice(0, 10);
    });

    for (const dateKey of dates) {
      await requestJson('/api/nutrition/logs', 'POST', {
        profile_id: profileId,
        date_key: dateKey,
        food_name: 'Daily intake',
        calories: 2000,
      });
      await requestJson('/api/calorie-burns', 'POST', {
        profile_id: profileId,
        date_key: dateKey,
        title: 'Recorded activity',
        calories: 100,
      });
    }

    for (const measurement of [
      { date_key: '2026-02-02', weight_kg: 75 },
      { date_key: '2026-02-09', weight_kg: 74.93 },
      { date_key: '2026-02-16', weight_kg: 74.86 },
      { date_key: '2026-02-23', weight_kg: 74.79 },
    ]) {
      await requestJson('/api/measurements', 'POST', {
        profile_id: profileId,
        ...measurement,
      });
    }

    await requestJson('/api/nutrition/logs', 'POST', {
      profile_id: profileId,
      date_key: '2026-03-03',
      food_name: 'Report day intake',
      calories: 1900,
    });
    await requestJson('/api/calorie-burns', 'POST', {
      profile_id: profileId,
      date_key: '2026-03-03',
      title: 'Report day activity',
      calories: 300,
    });

    const { data: report } = await requestJson(
      `/api/nutrition/report?profileId=${profileId}&date=2026-03-05`
    );
    const { data: daily } = await requestJson(
      `/api/nutrition/logs?profileId=${profileId}&date=2026-03-02`
    );
    const bmr = calculateBmr({
      weight_kg: 74.79,
      height_cm: goals.height_cm,
      age: new Date().getFullYear() - goals.birth_year,
      sex: goals.sex,
    });
    const calibratedMovement = Math.round(2000 + 0.01 * 7700 - 100 - bmr);

    expect(report.calorie_estimate_source).toBe('weight_trend');
    expect(report.days[1].movement_calories).toBe(calibratedMovement);
    expect(report.days[1].burned_calories).toBe(bmr + calibratedMovement + 300);
    expect(daily.energy_balance.calorie_estimate_source).toBe('weight_trend');
    expect(daily.energy_balance.base_burn_calories).toBe(bmr + calibratedMovement);
  });
});

describe('browser previous sets by routine', () => {
  beforeEach(async () => {
    await resetBrowserDbToClean();
  });

  it('prefers sets from the same routine and falls back to overall latest', async () => {
    const { data: profileData } = await requestJson('/api/profiles');
    const profileId = profileData.profiles[0].id as string;
    const { data: exAData } = await requestJson('/api/exercises', 'POST', { title: 'Curl' });
    const { data: exBData } = await requestJson('/api/exercises', 'POST', { title: 'Row' });
    const exAId = exAData.exercise.id as string;
    const exBId = exBData.exercise.id as string;

    const { data: r1 } = await requestJson('/api/routines', 'POST', {
      profile_id: profileId,
      title: 'Rutin 1',
      exercises: [],
    });
    const { data: r2 } = await requestJson('/api/routines', 'POST', {
      profile_id: profileId,
      title: 'Rutin 2',
      exercises: [],
    });

    await requestJson('/api/workouts', 'POST', {
      profile_id: profileId,
      routine_id: r1.routine.id,
      title: 'W1',
      start_time: '2026-03-05T10:00:00.000Z',
      end_time: '2026-03-05T10:45:00.000Z',
      exercises: [
        {
          exercise_template_id: exAId,
          sets: [{ type: 'normal', weight_kg: 22, reps: 10, completed: true }],
        },
      ],
    });
    await requestJson('/api/workouts', 'POST', {
      profile_id: profileId,
      routine_id: r2.routine.id,
      title: 'W2',
      start_time: '2026-03-07T10:00:00.000Z',
      end_time: '2026-03-07T10:45:00.000Z',
      exercises: [
        {
          exercise_template_id: exAId,
          sets: [{ type: 'normal', weight_kg: 17, reps: 12, completed: true }],
        },
        {
          exercise_template_id: exBId,
          sets: [{ type: 'normal', weight_kg: 40, reps: 8, completed: true }],
        },
      ],
    });

    const { data: prevR1 } = await requestJson(
      `/api/previous-sets?profileId=${profileId}&exerciseIds=${exAId},${exBId}&routineId=${r1.routine.id}`
    );
    expect(prevR1.previousSets[exAId][0]).toMatchObject({ weight_kg: 22, reps: 10 });
    expect(prevR1.previousSets[exBId][0]).toMatchObject({ weight_kg: 40, reps: 8 });

    const { data: prevGeneral } = await requestJson(
      `/api/previous-sets?profileId=${profileId}&exerciseIds=${exAId}`
    );
    expect(prevGeneral.previousSets[exAId][0]).toMatchObject({ weight_kg: 17, reps: 12 });
  });
});

describe('browser request validation', () => {
  beforeEach(async () => {
    await resetBrowserDbToClean();
  });

  it('answers 400 and names the field, like the server does', async () => {
    const { data } = await requestJson('/api/profiles');
    const profileId = data.profiles[0].id as string;

    const routine = await requestJson('/api/routines', 'POST', { profile_id: profileId, title: ' ' });
    expect(routine.response.status).toBe(400);
    expect(routine.data.error).toContain('title');

    const workout = await requestJson('/api/workouts', 'POST', {
      profile_id: profileId,
      title: 'Push',
      start_time: '2026-12-01T10:00:00.000Z',
      end_time: 'later',
    });
    expect(workout.response.status).toBe(400);
    expect(workout.data.error).toContain('end_time');
  });
});
