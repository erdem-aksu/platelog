import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPlateLogMcpServer } from '../../src/lib/mcp-server';

const testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'platelog-mcp-test-'));
process.env.GYM_DB_PATH = path.join(testDir, 'gym.db');
process.env.GYM_BACKUP_DIR = path.join(testDir, 'backups');

let profileId: string;

beforeAll(async () => {
  const db = await import('../../src/lib/db');
  const queries = await import('../../src/lib/queries');
  db.getDb();
  profileId = queries.createProfile({ name: 'MCP test profile', id: 'mcp-test-profile' }).id;
});

afterAll(() => {
  if (globalThis.__gymDb) {
    globalThis.__gymDb.close();
    globalThis.__gymDb = undefined;
  }
  fs.rmSync(testDir, { recursive: true, force: true });
});

function isTextContent(item: unknown): item is { type: 'text'; text: string } {
  return Boolean(
    item &&
    typeof item === 'object' &&
    'type' in item &&
    item.type === 'text' &&
    'text' in item &&
    typeof item.text === 'string'
  );
}

function readToolJson(result: unknown): Record<string, unknown> {
  if (!result || typeof result !== 'object' || !('content' in result) || !Array.isArray(result.content)) {
    throw new Error('Expected MCP tool result content.');
  }
  const text = result.content.find(isTextContent);
  if (!text) throw new Error('Expected MCP text result.');
  return JSON.parse(text.text) as Record<string, unknown>;
}

describe('MCP tool registration', () => {
  it('exposes diary, food, exercise, and profile management tools', async () => {
    const server = createPlateLogMcpServer();
    const client = new Client({ name: 'platelog-test', version: '1.0.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    try {
      await server.connect(serverTransport);
      await client.connect(clientTransport);
      const { tools } = await client.listTools();
      expect(tools).toHaveLength(41);
      const toolsByName = new Map(tools.map((tool) => [tool.name, tool]));

      expect(toolsByName.has('update_routine_exercise')).toBe(true);
      expect(toolsByName.has('update_food_entry')).toBe(true);
      expect(toolsByName.has('log_hydration')).toBe(true);
      expect(toolsByName.has('save_recipe')).toBe(true);
      expect(toolsByName.has('update_exercise')).toBe(true);
      expect(toolsByName.has('update_profile')).toBe(true);
      expect(toolsByName.has('list_gyms')).toBe(true);
      expect(toolsByName.has('create_gym')).toBe(true);
      expect(toolsByName.has('update_gym')).toBe(true);
      expect(toolsByName.has('delete_profile')).toBe(false);

      for (const name of [
        'log_food_entry',
        'log_hydration',
        'update_profile',
        'update_routine',
        'update_routine_exercise',
      ]) {
        expect(toolsByName.get(name)?.inputSchema.required).toContain('profile_id');
      }
      expect(toolsByName.get('delete_hydration_entry')?.inputSchema.required).toContain('confirm');

      const updateProfileProps = Object.keys(
        (toolsByName.get('update_profile')?.inputSchema.properties as Record<string, unknown>) ?? {}
      );
      expect(updateProfileProps).toContain('active_gym_id');
      expect(updateProfileProps).not.toContain('plate_inventory');
      expect(updateProfileProps).not.toContain('bar_inventory');
      expect(updateProfileProps).not.toContain('station_presets');
      expect(updateProfileProps).not.toContain('fixed_dumbbells');

      const updateGymProps = Object.keys(
        (toolsByName.get('update_gym')?.inputSchema.properties as Record<string, unknown>) ?? {}
      );
      expect(updateGymProps).toEqual(
        expect.arrayContaining([
          'gym_id',
          'plate_inventory',
          'bar_inventory',
          'station_presets',
          'fixed_dumbbells',
        ])
      );
    } finally {
      await client.close();
      await server.close();
    }
  });

  it('updates selected routine set fields through MCP without replacing the exercise', async () => {
    const queries = await import('../../src/lib/queries');
    const exerciseTemplate = queries.createExercise({ title: 'MCP partial update exercise' });
    const routine = queries.createRoutine({
      profile_id: profileId,
      title: 'MCP partial update routine',
      exercises: [{
        exercise_template_id: exerciseTemplate.id,
        rest_seconds: 90,
        sets: [{ type: 'normal', weight_kg: 40, reps: 8 }],
      }],
    });
    const routineExercise = routine.exercises[0];
    const set = routineExercise.sets[0];
    const server = createPlateLogMcpServer();
    const client = new Client({ name: 'platelog-test', version: '1.0.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    try {
      await server.connect(serverTransport);
      await client.connect(clientTransport);
      const result = readToolJson(await client.callTool({
        name: 'update_routine_exercise',
        arguments: {
          routine_id: routine.id,
          profile_id: profileId,
          routine_exercise_id: routineExercise.id,
          rest_seconds: 120,
          sets: [{ set_id: set.id, reps: 10 }],
        },
      }));

      expect(result.changed).toBe(true);
      expect(result.routine_exercise).toMatchObject({
        id: routineExercise.id,
        rest_seconds: 120,
        sets: [{ id: set.id, weight_kg: 40, reps: 10 }],
      });
      expect(queries.listRoutineVersions(routine.id)).toHaveLength(1);
    } finally {
      await client.close();
      await server.close();
    }
  });

  it('creates a food, logs it for an explicit profile, and returns it in the daily record', async () => {
    const server = createPlateLogMcpServer();
    const client = new Client({ name: 'platelog-test', version: '1.0.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    try {
      await server.connect(serverTransport);
      await client.connect(clientTransport);

      const foodResult = readToolJson(await client.callTool({
        name: 'create_custom_food',
        arguments: {
          name: 'MCP Test Oats',
          calories_per_100: 370,
          protein_per_100: 13,
          carbs_per_100: 62,
          fat_per_100: 7,
        },
      }));
      const food = foodResult.food as { id: string };
      expect(food.id).toMatch(/^custom_/);

      const logResult = readToolJson(await client.callTool({
        name: 'log_food_entry',
        arguments: {
          profile_id: profileId,
          food_id: food.id,
          meal_type: 'breakfast',
          grams: 50,
        },
      }));
      expect(logResult.profile_id).toBe(profileId);

      const dailyResult = readToolJson(await client.callTool({
        name: 'get_daily_nutrition',
        arguments: { profile_id: profileId },
      }));
      expect(JSON.stringify(dailyResult)).toContain('MCP Test Oats');

      await client.callTool({
        name: 'log_hydration',
        arguments: { profile_id: profileId, amount_ml: 350 },
      });
      await client.callTool({
        name: 'log_calorie_burn',
        arguments: { profile_id: profileId, title: 'Yürüyüş', calories: 200 },
      });
      const activityResult = readToolJson(await client.callTool({
        name: 'get_daily_activity_logs',
        arguments: { profile_id: profileId },
      }));
      expect(activityResult.hydration).toMatchObject({ total_ml: 350 });

      const summaryResult = readToolJson(await client.callTool({
        name: 'get_nutrition_summary',
        arguments: { profile_id: profileId, weeks: 1 },
      }));
      const latestWeek = (summaryResult.weeks as Array<Record<string, unknown>>)[0];
      expect(latestWeek).toMatchObject({
        days_logged: 1,
        avg_calories: 185,
        avg_water_ml: 350,
        total_intake_calories: 185,
        calorie_estimate_source: 'movement_level',
      });
      expect(typeof latestWeek.total_burned_calories).toBe('number');
      expect(latestWeek.total_burned_calories as number).toBeGreaterThan(200);
      expect(latestWeek.total_deficit_calories).toBe(
        (latestWeek.total_intake_calories as number) - (latestWeek.total_burned_calories as number)
      );
      expect(latestWeek.avg_burned_calories).toBe(latestWeek.total_burned_calories);
      expect(typeof latestWeek.estimated_weight_change_kg).toBe('number');

      const createdGymResult = readToolJson(await client.callTool({
        name: 'create_gym',
        arguments: {
          name: 'MCP Ticari Salon',
          preset: 'commercial',
          profile_id: profileId,
        },
      }));
      const createdGym = createdGymResult.gym as { id: string; fixed_dumbbells: boolean };
      expect(createdGym.fixed_dumbbells).toBe(true);

      const gymsResult = readToolJson(await client.callTool({
        name: 'list_gyms',
        arguments: {},
      }));
      expect(JSON.stringify(gymsResult)).toContain('MCP Ticari Salon');

      const updatedGymResult = readToolJson(await client.callTool({
        name: 'update_gym',
        arguments: {
          gym_id: createdGym.id,
          name: 'MCP Ticari Salon 2',
          fixed_dumbbells: false,
        },
      }));
      expect(updatedGymResult.gym).toMatchObject({
        id: createdGym.id,
        name: 'MCP Ticari Salon 2',
        fixed_dumbbells: false,
      });

      const profilesResult = readToolJson(await client.callTool({
        name: 'list_profiles',
        arguments: {},
      }));
      const mcpProfile = (profilesResult.profiles as Array<Record<string, unknown>>).find(
        (p) => p.id === profileId
      );
      expect(mcpProfile?.active_gym_id).toBe(createdGym.id);
    } finally {
      await client.close();
      await server.close();
    }
  });
});
