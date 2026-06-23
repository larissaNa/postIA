import { useState } from 'react';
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
  Menu,
  X,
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

export function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);
  const { isAdmin } = useUserRole();
  const { signOut } = useAuth();
  const location = useLocation();

  const toggleMenu = () => setIsOpen((prev) => !prev);
  const closeMenu = () => setIsOpen(false);

  return (
    <div className="md:hidden">
      {/* Top bar with hamburger */}
      <header className="sticky top-0 z-50 flex items-center justify-between h-14 px-4 border-b border-border bg-card">
        <span className="text-base font-semibold text-foreground">
          POSTIA
        </span>
        <button
          onClick={toggleMenu}
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
          aria-label={isOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={isOpen}
          aria-controls="mobile-nav-menu"
        >
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </header>

      {/* Collapsible menu overlay */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/50"
            onClick={closeMenu}
            aria-hidden="true"
          />

          {/* Menu panel */}
          <nav
            id="mobile-nav-menu"
            className="fixed top-14 left-0 right-0 z-50 bg-card border-b border-border shadow-lg max-h-[calc(100vh-3.5rem)] overflow-y-auto"
            aria-label="Navegação principal"
          >
            <ul className="px-3 py-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  location.pathname === item.to ||
                  (item.to !== '/dashboard' &&
                    item.to !== '/planning' &&
                    item.to !== '/content/generate' &&
                    location.pathname.startsWith(item.to));

                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={closeMenu}
                      className={`flex items-center gap-3 px-3 min-h-[44px] rounded-md text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                      }`}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <Icon className="h-5 w-5 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}

              {/* Admin link - visible only for admin role */}
              {isAdmin && (
                <li>
                  <NavLink
                    to="/admin"
                    onClick={closeMenu}
                    className={`flex items-center gap-3 px-3 min-h-[44px] rounded-md text-sm font-medium transition-colors ${
                      location.pathname.startsWith('/admin')
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                    }`}
                    aria-current={location.pathname.startsWith('/admin') ? 'page' : undefined}
                  >
                    <Shield className="h-5 w-5 shrink-0" />
                    <span>Admin</span>
                  </NavLink>
                </li>
              )}

              {/* Logout */}
              <li className="border-t border-border pt-2 mt-2">
                <button
                  onClick={() => {
                    signOut();
                    closeMenu();
                  }}
                  className="flex items-center gap-3 w-full px-3 min-h-[44px] rounded-md text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                  aria-label="Sair da aplicação"
                >
                  <LogOut className="h-5 w-5 shrink-0" />
                  <span>Sair</span>
                </button>
              </li>
            </ul>
          </nav>
        </>
      )}
    </div>
  );
}
