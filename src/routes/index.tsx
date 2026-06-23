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
import { ContentPlanningPage } from '../views/planning/ContentPlanningPage';
import { PlanDetailPage } from '../views/planning/PlanDetailPage';
import { CalendarPage } from '../views/calendar/CalendarPage';
import { ContentGenerationPage } from '../views/content/ContentGenerationPage';
import { ContentLibraryPage } from '../views/content/ContentLibraryPage';
import { PostDetailPage } from '../views/content/PostDetailPage';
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
            path: '/content/library',
            element: <ContentLibraryPage />,
          },
          {
            path: '/content/:id',
            element: <PostDetailPage />,
          },
          {
            path: '/planning',
            element: <ContentPlanningPage />,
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
