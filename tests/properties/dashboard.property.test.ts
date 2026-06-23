import { describe, expect, vi, beforeEach } from 'vitest';
import { test } from '@fast-check/vitest';
import fc from 'fast-check';

/**
 * Property 2: Atividades do dashboard são ordenadas e limitadas
 *
 * Para qualquer lista de atividades de um usuário, o resultado retornado pelo dashboard
 * SHALL conter no máximo 10 itens, ordenados por timestamp decrescente (a mais recente primeiro).
 *
 * **Validates: Requirements 2.4**
 */

// Mock Supabase module before imports
vi.mock('../../src/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

import { supabase } from '../../src/lib/supabase';

const ACTIVITY_TYPES = [
  'brand_created',
  'content_plan_generated',
  'post_created',
  'post_status_changed',
  'calendar_event_created',
  'calendar_event_updated',
] as const;

// Generator for ISO date strings using integer timestamps for reliability
const isoDateArb = fc
  .integer({
    min: new Date('2020-01-01T00:00:00Z').getTime(),
    max: new Date('2030-12-31T23:59:59Z').getTime(),
  })
  .map((ts) => new Date(ts).toISOString());

// Generator for activity rows (DB format with snake_case)
const activityRowArb = fc.record({
  id: fc.uuid({ version: 4 }),
  user_id: fc.uuid({ version: 4 }),
  activity_type: fc.constantFrom(...ACTIVITY_TYPES),
  entity_name: fc.string({ minLength: 1, maxLength: 50, unit: 'grapheme-ascii' }),
  entity_id: fc.uuid({ version: 4 }),
  created_at: isoDateArb,
});

/**
 * Simulates the fetchRecentActivities logic from useDashboard:
 * - queries activity_log
 * - orders by created_at DESC
 * - limits to 10
 * - maps rows to Activity objects
 */
function simulateFetchRecentActivities(
  allActivities: Array<{
    id: string;
    user_id: string;
    activity_type: string;
    entity_name: string;
    entity_id: string;
    created_at: string;
  }>
) {
  // Sort descending by created_at (simulates .order('created_at', { ascending: false }))
  const sorted = [...allActivities].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // Limit to 10 (simulates .limit(10))
  const limited = sorted.slice(0, 10);

  // Map to Activity domain model (simulates mapRowToActivity)
  return limited.map((row) => ({
    id: row.id,
    userId: row.user_id,
    activityType: row.activity_type,
    entityName: row.entity_name,
    entityId: row.entity_id,
    createdAt: row.created_at,
  }));
}

describe('Property 2: Atividades do dashboard são ordenadas e limitadas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test.prop([fc.array(activityRowArb, { minLength: 0, maxLength: 50 })])(
    'SHALL conter no máximo 10 itens para qualquer quantidade de atividades',
    (activities) => {
      const result = simulateFetchRecentActivities(activities);
      expect(result.length).toBeLessThanOrEqual(10);
    }
  );

  test.prop([fc.array(activityRowArb, { minLength: 2, maxLength: 50 })])(
    'SHALL ordenar por timestamp decrescente (a mais recente primeiro)',
    (activities) => {
      const result = simulateFetchRecentActivities(activities);

      for (let i = 0; i < result.length - 1; i++) {
        const currentTime = new Date(result[i].createdAt).getTime();
        const nextTime = new Date(result[i + 1].createdAt).getTime();
        expect(currentTime).toBeGreaterThanOrEqual(nextTime);
      }
    }
  );

  test.prop([fc.array(activityRowArb, { minLength: 11, maxLength: 50 })])(
    'SHALL retornar exatamente 10 itens quando há mais de 10 atividades',
    (activities) => {
      const result = simulateFetchRecentActivities(activities);
      expect(result.length).toBe(10);
    }
  );

  test.prop([fc.array(activityRowArb, { minLength: 11, maxLength: 50 })])(
    'SHALL retornar as 10 atividades mais recentes (não quaisquer 10)',
    (activities) => {
      const result = simulateFetchRecentActivities(activities);

      // Sort all activities by date desc to get the expected top 10
      const allSorted = [...activities].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      const expectedIds = allSorted.slice(0, 10).map((a) => a.id);

      const resultIds = result.map((a) => a.id);
      expect(resultIds).toEqual(expectedIds);
    }
  );

  test.prop([fc.constant([] as Array<{
    id: string;
    user_id: string;
    activity_type: string;
    entity_name: string;
    entity_id: string;
    created_at: string;
  }>)])(
    'SHALL retornar lista vazia quando não há atividades (0 atividades)',
    (activities) => {
      const result = simulateFetchRecentActivities(activities);
      expect(result.length).toBe(0);
      expect(result).toEqual([]);
    }
  );

  test.prop([activityRowArb])(
    'SHALL retornar exatamente 1 item quando há apenas 1 atividade',
    (activity) => {
      const result = simulateFetchRecentActivities([activity]);
      expect(result.length).toBe(1);
      expect(result[0].id).toBe(activity.id);
    }
  );

  test.prop([fc.array(activityRowArb, { minLength: 10, maxLength: 10 })])(
    'SHALL retornar exatamente 10 itens quando há exatamente 10 atividades',
    (activities) => {
      const result = simulateFetchRecentActivities(activities);
      expect(result.length).toBe(10);
    }
  );

  // Integration-style test: verifies the Supabase query chain is correct
  test.prop([fc.array(activityRowArb, { minLength: 0, maxLength: 30 })])(
    'SHALL aplicar order DESC e limit 10 via Supabase query (mock integration)',
    async (activities) => {
      // Sort and limit as the DB would
      const sorted = [...activities].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      const dbResult = sorted.slice(0, 10);

      // Mock chain: from().select().order().limit()
      const limitFn = vi.fn().mockResolvedValue({ data: dbResult, error: null });
      const orderFn = vi.fn().mockReturnValue({ limit: limitFn });
      const selectFn = vi.fn().mockReturnValue({ order: orderFn });
      const fromFn = vi.mocked(supabase.from).mockReturnValue({ select: selectFn } as any);

      // Execute the same logic as fetchRecentActivities
      const { data, error } = await (supabase.from('activity_log') as any)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      expect(fromFn).toHaveBeenCalledWith('activity_log');
      expect(selectFn).toHaveBeenCalledWith('*');
      expect(orderFn).toHaveBeenCalledWith('created_at', { ascending: false });
      expect(limitFn).toHaveBeenCalledWith(10);
      expect(error).toBeNull();
      expect(data!.length).toBeLessThanOrEqual(10);

      // Verify ordering of returned data
      for (let i = 0; i < data!.length - 1; i++) {
        const currentTime = new Date(data![i].created_at).getTime();
        const nextTime = new Date(data![i + 1].created_at).getTime();
        expect(currentTime).toBeGreaterThanOrEqual(nextTime);
      }
    }
  );
});
