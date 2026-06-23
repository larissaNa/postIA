import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Palette,
  Sparkles,
  Library,
  FileText,
  CalendarDays,
  Shield,
  LogOut,
  Images,
  Film,
  Lightbulb,
  RefreshCw,
  ListOrdered,
  BrainCircuit,
} from 'lucide-react';
import { useUserRole } from '../../viewmodels/useUserRole';
import { useAuth } from '../../viewmodels/useAuth';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/brands', label: 'Marcas', icon: Palette },
  { to: '/content/generate', label: 'Gerar Post', icon: Sparkles },
  { to: '/content/carousels/generate', label: 'Gerar Carrossel', icon: Images },
  { to: '/content/stories/generate', label: 'Gerar Stories', icon: Film },
  { to: '/content/ideas', label: 'Banco de Ideias', icon: Lightbulb },
  { to: '/content/rewrite', label: 'Reescrever', icon: RefreshCw },
  { to: '/content/library', label: 'Biblioteca', icon: Library },
  { to: '/queue', label: 'Fila de Geração', icon: ListOrdered },
  { to: '/planning', label: 'Planejamento', icon: FileText },
  { to: '/planning/smart', label: 'Planejamento IA', icon: BrainCircuit },
  { to: '/calendar', label: 'Calendário', icon: CalendarDays },
];

export function Sidebar() {
  const { isAdmin } = useUserRole();
  const { signOut } = useAuth();
  const location = useLocation();

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:border-r border-border bg-card h-screen sticky top-0">
      <div className="flex flex-col h-full">
        {/* Logo / Brand */}
        <div className="flex items-center h-16 px-6 border-b border-border">
          <span className="text-lg font-semibold text-foreground">
            POSTIA
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navegação principal">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              location.pathname === item.to ||
              (item.to !== '/dashboard' &&
                item.to !== '/planning' &&
                item.to !== '/content/generate' &&
                location.pathname.startsWith(item.to));

            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          {/* Admin link - visible only for admin role */}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                location.pathname.startsWith('/admin')
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              }`}
              aria-current={location.pathname.startsWith('/admin') ? 'page' : undefined}
            >
              <Shield className="h-5 w-5 shrink-0" />
              <span>Admin</span>
            </NavLink>
          )}
        </nav>

        {/* Logout button */}
        <div className="px-3 py-4 border-t border-border">
          <button
            onClick={signOut}
            className="flex items-center gap-3 w-full px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
            aria-label="Sair da aplicação"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            <span>Sair</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
