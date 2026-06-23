import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import type {
  DashboardStats,
  Activity,
  CalendarEvent,
  PostStatus,
  ActivityType,
} from '../models/types';

interface ActivityRow {
  id: string;
  user_id: string;
  activity_type: string;
  entity_name: string;
  entity_id: string;
  created_at: string;
}

interface CalendarEventRow {
  id: string;
  post_id: string;
  user_id: string;
  scheduled_date: string;
  created_at: string;
  updated_at: string;
}

function mapRowToActivity(row: ActivityRow): Activity {
  return {
    id: row.id,
    userId: row.user_id,
    activityType: row.activity_type as ActivityType,
    entityName: row.entity_name,
    entityId: row.entity_id,
    createdAt: row.created_at,
  };
}

function mapRowToCalendarEvent(row: CalendarEventRow): CalendarEvent {
  return {
    id: row.id,
    postId: row.post_id,
    userId: row.user_id,
    scheduledDate: row.scheduled_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function fetchDashboardStats(): Promise<DashboardStats> {
  const [brandsResult, plansResult, postsResult] = await Promise.all([
    supabase.from('brands').select('id', { count: 'exact', head: true }),
    supabase.from('content_plans').select('id', { count: 'exact', head: true }),
    supabase.from('posts').select('id, status'),
  ]);

  if (brandsResult.error) {
    throw new Error(`Erro ao buscar total de marcas: ${brandsResult.error.message}`);
  }
  if (plansResult.error) {
    throw new Error(`Erro ao buscar total de planos: ${plansResult.error.message}`);
  }
  if (postsResult.error) {
    throw new Error(`Erro ao buscar posts: ${postsResult.error.message}`);
  }

  const posts = postsResult.data || [];
  const totalPosts = posts.length;

  const postsByStatus: Record<PostStatus, number> = {
    draft: 0,
    ready: 0,
    archived: 0,
  };

  for (const post of posts) {
    const status = post.status as PostStatus;
    if (status in postsByStatus) {
      postsByStatus[status]++;
    }
  }

  return {
    totalBrands: brandsResult.count ?? 0,
    totalPlans: plansResult.count ?? 0,
    totalPosts,
    postsByStatus,
  };
}

async function fetchRecentActivities(): Promise<Activity[]> {
  const { data, error } = await supabase
    .from('activity_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) {
    throw new Error(`Erro ao buscar atividades recentes: ${error.message}`);
  }

  return (data as ActivityRow[]).map(mapRowToActivity);
}

async function fetchUpcomingEvents(): Promise<CalendarEvent[]> {
  const today = new Date().toISOString().split('T')[0];

  const { data, error } = await supabase
    .from('calendar_events')
    .select('*')
    .gte('scheduled_date', today)
    .order('scheduled_date', { ascending: true })
    .limit(5);

  if (error) {
    throw new Error(`Erro ao buscar eventos futuros: ${error.message}`);
  }

  return (data as CalendarEventRow[]).map(mapRowToCalendarEvent);
}

export function useDashboard() {
  const statsQuery = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: fetchDashboardStats,
  });

  const activitiesQuery = useQuery({
    queryKey: ['dashboard', 'recentActivities'],
    queryFn: fetchRecentActivities,
  });

  const eventsQuery = useQuery({
    queryKey: ['dashboard', 'upcomingEvents'],
    queryFn: fetchUpcomingEvents,
  });

  const isLoading = statsQuery.isLoading || activitiesQuery.isLoading || eventsQuery.isLoading;
  const error = statsQuery.error || activitiesQuery.error || eventsQuery.error;

  const refetch = () => {
    statsQuery.refetch();
    activitiesQuery.refetch();
    eventsQuery.refetch();
  };

  return {
    stats: statsQuery.data ?? null,
    recentActivities: activitiesQuery.data ?? [],
    upcomingEvents: eventsQuery.data ?? [],
    postsByStatus: statsQuery.data?.postsByStatus ?? { draft: 0, ready: 0, archived: 0 },
    isLoading,
    error: error as Error | null,
    refetch,
  };
}
