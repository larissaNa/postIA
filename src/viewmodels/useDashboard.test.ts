import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useDashboard } from './useDashboard';

// Mock supabase
vi.mock('../lib/supabase', () => {
  const mockFrom = vi.fn();
  return {
    supabase: {
      from: mockFrom,
    },
  };
});

import { supabase } from '../lib/supabase';

const mockFrom = supabase.from as ReturnType<typeof vi.fn>;

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('useDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function setupMocks(options?: {
    brandsCount?: number;
    plansCount?: number;
    posts?: Array<{ id: string; status: string }>;
    activities?: Array<Record<string, unknown>>;
    events?: Array<Record<string, unknown>>;
    brandsError?: string;
    postsError?: string;
    activitiesError?: string;
    eventsError?: string;
  }) {
    const {
      brandsCount = 3,
      plansCount = 5,
      posts = [
        { id: '1', status: 'draft' },
        { id: '2', status: 'ready' },
        { id: '3', status: 'archived' },
        { id: '4', status: 'draft' },
      ],
      activities = [
        {
          id: 'a1',
          user_id: 'u1',
          activity_type: 'brand_created',
          entity_name: 'Brand 1',
          entity_id: 'b1',
          created_at: '2024-01-10T10:00:00Z',
        },
      ],
      events = [
        {
          id: 'e1',
          post_id: 'p1',
          user_id: 'u1',
          scheduled_date: '2024-12-20',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
      ],
      brandsError,
      postsError,
      activitiesError,
      eventsError,
    } = options ?? {};

    mockFrom.mockImplementation((table: string) => {
      if (table === 'brands') {
        return {
          select: () => ({
            count: brandsError ? undefined : brandsCount,
            data: null,
            error: brandsError ? { message: brandsError } : null,
          }),
        };
      }
      if (table === 'content_plans') {
        return {
          select: () => ({
            count: plansCount,
            data: null,
            error: null,
          }),
        };
      }
      if (table === 'posts') {
        return {
          select: () => ({
            data: postsError ? null : posts,
            error: postsError ? { message: postsError } : null,
          }),
        };
      }
      if (table === 'activity_log') {
        return {
          select: () => ({
            order: () => ({
              limit: () => ({
                data: activitiesError ? null : activities,
                error: activitiesError ? { message: activitiesError } : null,
              }),
            }),
          }),
        };
      }
      if (table === 'calendar_events') {
        return {
          select: () => ({
            gte: () => ({
              order: () => ({
                limit: () => ({
                  data: eventsError ? null : events,
                  error: eventsError ? { message: eventsError } : null,
                }),
              }),
            }),
          }),
        };
      }
      return { select: () => ({ data: null, error: null }) };
    });
  }

  it('should return loading state initially', () => {
    setupMocks();
    const { result } = renderHook(() => useDashboard(), { wrapper: createWrapper() });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.stats).toBeNull();
    expect(result.current.recentActivities).toEqual([]);
    expect(result.current.upcomingEvents).toEqual([]);
  });

  it('should fetch stats correctly', async () => {
    setupMocks({
      brandsCount: 3,
      plansCount: 5,
      posts: [
        { id: '1', status: 'draft' },
        { id: '2', status: 'ready' },
        { id: '3', status: 'archived' },
        { id: '4', status: 'draft' },
      ],
    });

    const { result } = renderHook(() => useDashboard(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.stats).toEqual({
      totalBrands: 3,
      totalPlans: 5,
      totalPosts: 4,
      postsByStatus: { draft: 2, ready: 1, archived: 1 },
    });
  });

  it('should fetch recent activities correctly', async () => {
    setupMocks({
      activities: [
        {
          id: 'a1',
          user_id: 'u1',
          activity_type: 'brand_created',
          entity_name: 'Brand 1',
          entity_id: 'b1',
          created_at: '2024-01-10T10:00:00Z',
        },
        {
          id: 'a2',
          user_id: 'u1',
          activity_type: 'post_created',
          entity_name: 'Post 1',
          entity_id: 'p1',
          created_at: '2024-01-09T10:00:00Z',
        },
      ],
    });

    const { result } = renderHook(() => useDashboard(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.recentActivities).toHaveLength(2);
    expect(result.current.recentActivities[0]).toEqual({
      id: 'a1',
      userId: 'u1',
      activityType: 'brand_created',
      entityName: 'Brand 1',
      entityId: 'b1',
      createdAt: '2024-01-10T10:00:00Z',
    });
  });

  it('should fetch upcoming events correctly', async () => {
    setupMocks({
      events: [
        {
          id: 'e1',
          post_id: 'p1',
          user_id: 'u1',
          scheduled_date: '2024-12-20',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
      ],
    });

    const { result } = renderHook(() => useDashboard(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.upcomingEvents).toHaveLength(1);
    expect(result.current.upcomingEvents[0]).toEqual({
      id: 'e1',
      postId: 'p1',
      userId: 'u1',
      scheduledDate: '2024-12-20',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    });
  });

  it('should return postsByStatus separately', async () => {
    setupMocks({
      posts: [
        { id: '1', status: 'draft' },
        { id: '2', status: 'draft' },
        { id: '3', status: 'ready' },
      ],
    });

    const { result } = renderHook(() => useDashboard(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.postsByStatus).toEqual({ draft: 2, ready: 1, archived: 0 });
  });

  it('should handle errors from stats query', async () => {
    setupMocks({ brandsError: 'Network error' });

    const { result } = renderHook(() => useDashboard(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeTruthy();
    expect(result.current.error?.message).toContain('Erro ao buscar total de marcas');
  });

  it('should provide a refetch function', async () => {
    setupMocks();

    const { result } = renderHook(() => useDashboard(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(typeof result.current.refetch).toBe('function');
  });

  it('should return empty defaults when no data', async () => {
    setupMocks({
      brandsCount: 0,
      plansCount: 0,
      posts: [],
      activities: [],
      events: [],
    });

    const { result } = renderHook(() => useDashboard(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.stats).toEqual({
      totalBrands: 0,
      totalPlans: 0,
      totalPosts: 0,
      postsByStatus: { draft: 0, ready: 0, archived: 0 },
    });
    expect(result.current.recentActivities).toEqual([]);
    expect(result.current.upcomingEvents).toEqual([]);
  });
});
