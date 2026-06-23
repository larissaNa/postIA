import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { AdminRoute } from './AdminRoute';
import { Layout } from '../views/shared/Layout';
import { DashboardPage } from '../views/dashboard/DashboardPage';
import { LoginPage } from '../views/auth/LoginPage';
import { RegisterPage } from '../views/auth/RegisterPage';
import { ResetPasswordPage } from '../views/auth/ResetPasswordPage';
import { BrandsListPage } from '../views/brands/BrandsListPage';
import { BrandFormPage } from '../views/brands/BrandFormPage';
import { BrandKnowledgePage } from '../views/brands/BrandKnowledgePage';
import { ContentPlanningPage } from '../views/planning/ContentPlanningPage';
import { PlanDetailPage } from '../views/planning/PlanDetailPage';
import { SmartPlanningPage } from '../views/planning/SmartPlanningPage';
import { CalendarPage } from '../views/calendar/CalendarPage';
import { ContentGenerationPage } from '../views/content/ContentGenerationPage';
import { ContentLibraryPage } from '../views/content/ContentLibraryPage';
import { PostDetailPage } from '../views/content/PostDetailPage';
import { CarouselGenerationPage } from '../views/content/CarouselGenerationPage';
import { StoryGenerationPage } from '../views/content/StoryGenerationPage';
import { IdeaBankPage } from '../views/content/IdeaBankPage';
import { RewriteContentPage } from '../views/content/RewriteContentPage';
import { ContentVersionHistoryPage } from '../views/content/ContentVersionHistoryPage';
import { GenerationQueuePage } from '../views/queue/GenerationQueuePage';
import { AdminUsersPage as AdminUsersPageView } from '../views/admin/AdminUsersPage';

// Placeholder para páginas ainda não implementadas
function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <h1 className="text-2xl font-semibold text-muted-foreground">{title}</h1>
    </div>
  );
}

// Admin pages (placeholders)
function AdminPage() {
  return <PlaceholderPage title="Admin" />;
}

function AdminUsersPage() {
  return <AdminUsersPageView />;
}

export const router = createBrowserRouter([
  // Public routes
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    path: '/reset-password',
    element: <ResetPasswordPage />,
  },

  // Protected routes (require authentication)
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <Layout />,
        children: [
          {
            path: '/dashboard',
            element: <DashboardPage />,
          },
          {
            path: '/brands',
            element: <BrandsListPage />,
          },
          {
            path: '/brands/new',
            element: <BrandFormPage />,
          },
          {
            path: '/brands/:id/edit',
            element: <BrandFormPage />,
          },
          {
            path: '/content/generate',
            element: <ContentGenerationPage />,
          },
          {
            path: '/content/carousels/generate',
            element: <CarouselGenerationPage />,
          },
          {
            path: '/content/stories/generate',
            element: <StoryGenerationPage />,
          },
          {
            path: '/content/ideas',
            element: <IdeaBankPage />,
          },
          {
            path: '/content/rewrite',
            element: <RewriteContentPage />,
          },
          {
            path: '/content/:contentType/:contentId/versions',
            element: <ContentVersionHistoryPage />,
          },
          {
            path: '/content/library',
            element: <ContentLibraryPage />,
          },
          {
            path: '/content/:id',
            element: <PostDetailPage />,
          },
          {
            path: '/brands/:brandId/knowledge',
            element: <BrandKnowledgePage />,
          },
          {
            path: '/queue',
            element: <GenerationQueuePage />,
          },
          {
            path: '/planning',
            element: <ContentPlanningPage />,
          },
          {
            path: '/planning/smart',
            element: <SmartPlanningPage />,
          },
          {
            path: '/planning/:id',
            element: <PlanDetailPage />,
          },
          {
            path: '/calendar',
            element: <CalendarPage />,
          },

          // Admin routes (require admin role)
          {
            element: <AdminRoute />,
            children: [
              {
                path: '/admin',
                element: <AdminPage />,
              },
              {
                path: '/admin/users',
                element: <AdminUsersPage />,
              },
            ],
          },
        ],
      },
    ],
  },

  // Redirect root to dashboard
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
  },
]);
