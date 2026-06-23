import { useDashboard } from '@/viewmodels/useDashboard';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { Button } from '@/shared/components/ui/button';
import type { Activity, CalendarEvent, PostStatus } from '@/models/types';

// ============================================================
// Helpers
// ============================================================

const activityTypeLabels: Record<string, string> = {
  brand_created: 'Marca criada',
  content_plan_generated: 'Plano gerado',
  post_created: 'Post criado',
  post_status_changed: 'Status alterado',
  calendar_event_created: 'Evento criado',
  calendar_event_updated: 'Evento atualizado',
};

const statusLabels: Record<PostStatus, string> = {
  draft: 'Rascunho',
  ready: 'Pronto',
  archived: 'Arquivado',
};

function getRelativeTime(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) return 'agora mesmo';
  if (diffMinutes < 60) return `há ${diffMinutes}min`;
  if (diffHours < 24) return `há ${diffHours}h`;
  if (diffDays < 7) return `há ${diffDays}d`;
  return date.toLocaleDateString('pt-BR');
}

function formatEventDate(dateString: string): string {
  const date = new Date(dateString + 'T00:00:00');
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
  });
}

// ============================================================
// Loading Skeleton
// ============================================================

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* Stat cards skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Posts by status skeleton */}
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-36" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Activities and events skeleton */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-36" />
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ============================================================
// Error State
// ============================================================

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
      <div className="text-center space-y-2">
        <h2 className="text-xl font-semibold text-destructive">Erro ao carregar dashboard</h2>
        <p className="text-sm text-muted-foreground max-w-md">
          {error.message || 'Ocorreu um erro ao carregar os dados. Tente novamente.'}
        </p>
      </div>
      <Button onClick={onRetry} variant="outline">
        Tentar novamente
      </Button>
    </div>
  );
}

// ============================================================
// Stat Cards
// ============================================================

function StatCard({ title, value }: { title: string; value: number }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-bold">{value}</p>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Posts By Status
// ============================================================

function PostsByStatusCard({ postsByStatus }: { postsByStatus: Record<PostStatus, number> }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Posts por Status</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {(Object.keys(statusLabels) as PostStatus[]).map((status) => (
            <div
              key={status}
              className="flex flex-col items-center rounded-md border border-border p-4"
            >
              <span className="text-2xl font-bold">{postsByStatus[status]}</span>
              <span className="text-xs text-muted-foreground">{statusLabels[status]}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Recent Activities
// ============================================================

function RecentActivitiesCard({ activities }: { activities: Activity[] }) {
  if (activities.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Atividades Recentes</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-6">
            Nenhuma atividade recente encontrada.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Atividades Recentes</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {activities.map((activity) => (
            <li
              key={activity.id}
              className="flex items-center justify-between border-b border-border pb-2 last:border-0 last:pb-0"
            >
              <div className="flex flex-col">
                <span className="text-sm font-medium">
                  {activityTypeLabels[activity.activityType] || activity.activityType}
                </span>
                <span className="text-xs text-muted-foreground">
                  {activity.entityName}
                </span>
              </div>
              <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">
                {getRelativeTime(activity.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Upcoming Events
// ============================================================

function UpcomingEventsCard({ events }: { events: CalendarEvent[] }) {
  if (events.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Próximos Eventos</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-6">
            Nenhum evento agendado.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Próximos Eventos</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {events.map((event) => (
            <li
              key={event.id}
              className="flex items-center justify-between border-b border-border pb-2 last:border-0 last:pb-0"
            >
              <div className="flex flex-col">
                <span className="text-sm font-medium">
                  {event.post?.title || `Post ${event.postId.slice(0, 8)}...`}
                </span>
              </div>
              <span className="text-xs font-medium text-muted-foreground whitespace-nowrap ml-2">
                {formatEventDate(event.scheduledDate)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

// ============================================================
// DashboardPage
// ============================================================

export function DashboardPage() {
  const { stats, recentActivities, upcomingEvents, postsByStatus, isLoading, error, refetch } =
    useDashboard();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <DashboardSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <DashboardError error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard title="Total de Marcas" value={stats?.totalBrands ?? 0} />
        <StatCard title="Total de Planos" value={stats?.totalPlans ?? 0} />
        <StatCard title="Total de Posts" value={stats?.totalPosts ?? 0} />
      </div>

      {/* Posts by Status */}
      <PostsByStatusCard postsByStatus={postsByStatus} />

      {/* Activities and Events */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RecentActivitiesCard activities={recentActivities} />
        <UpcomingEventsCard events={upcomingEvents} />
      </div>
    </div>
  );
}
