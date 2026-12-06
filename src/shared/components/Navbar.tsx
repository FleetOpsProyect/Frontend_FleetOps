import { useLocation } from 'react-router-dom';
import { FiMenu, FiSidebar, FiUser } from 'react-icons/fi';
import { APP_NAVIGATION } from '../../router/routes.config';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../utils/roles';

interface NavbarProps {
  desktopSidebarOpen: boolean;
  onToggleDesktopSidebar: () => void;
  onOpenMobileMenu: () => void;
}

export function Navbar({
  desktopSidebarOpen,
  onToggleDesktopSidebar,
  onOpenMobileMenu,
}: NavbarProps) {
  const { session } = useAuth();
  const { pathname } = useLocation();
  const activeRoute = APP_NAVIGATION.find((item) => pathname.startsWith(item.path));

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menú lateral"
          className="rounded-md p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden cursor-pointer"
        >
          <FiMenu className="h-5 w-5" aria-hidden="true" />
        </button>

        {!desktopSidebarOpen ? (
          <button
            type="button"
            onClick={onToggleDesktopSidebar}
            aria-label="Mostrar barra lateral"
            title="Mostrar menú lateral"
            className="hidden rounded-md p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 lg:inline-flex cursor-pointer"
          >
            <FiSidebar className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}

        <div className="min-w-0">
          <p className="truncate text-xs text-slate-500">
            {activeRoute ? `${activeRoute.section} / ${activeRoute.label}` : 'FleetOps'}
          </p>
        </div>
      </div>

      {session ? (
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <FiUser className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span className="font-medium text-slate-800">{session.username}</span>
          <span className="hidden text-slate-400 sm:inline">/</span>
          <span className="hidden text-slate-500 sm:inline">{getRoleLabel(session.role)}</span>
        </div>
      ) : null}
    </header>
  );
}
