import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';

export function Layout() {
  return (
    <div className="min-h-screen bg-background">
      {/* Mobile navigation - visible on < 768px */}
      <MobileNav />

      {/* Desktop layout: sidebar + content */}
      <div className="flex min-h-screen">
        {/* Sidebar - visible on md+ (≥768px) */}
        <Sidebar />

        {/* Main content area */}
        <main className="flex-1 min-w-0 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
