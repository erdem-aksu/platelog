import { beforeEach, describe, expect, it } from 'vitest';
import { handleBrowserApi, resetBrowserDbToClean } from '../../src/lib/browser-db';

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
    const { data: createdData } = await requestJson('/api/routines', 'POST', {
      profile_id: profileId,
      title: 'Rutin v1',
      exercises: [],
    });
    const routineId = createdData.routine.id as string;

    await requestJson(`/api/routines/${routineId}`, 'PUT', { title: 'Rutin v2' });
    const { data: versionsData } = await requestJson(`/api/routines/${routineId}/versions`);
    expect(versionsData.versions).toHaveLength(1);
    expect(versionsData.versions[0]).toMatchObject({ version_number: 1, title: 'Rutin v1' });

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
    expect(report.total_burned_calories).toBe(2 * report.days[0].bmr_calories);
    expect(report.total_deficit_calories).toBe(3000 - 2 * report.days[0].bmr_calories);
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
    expect(report.days[1].burned_calories).toBe(report.days[1].bmr_calories + 300);
    expect(report.days[1].net_calories).toBe(2000 - report.days[1].burned_calories);
    expect(report.days[2]).toMatchObject({ workout_calories: 400, net_calories: null });
    expect(report.total_burned_calories).toBe(report.days[1].burned_calories);
    expect(report.total_deficit_calories).toBe(2000 - report.days[1].burned_calories);
    expect(report.estimated_weight_change_kg).toBe(
      Math.round((report.total_deficit_calories / 7700) * 100) / 100 || 0
    );
  });
});