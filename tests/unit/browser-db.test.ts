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