import { NavLink } from 'react-router-dom';
import { FiChevronLeft, FiLogOut, FiX } from 'react-icons/fi';
import { getNavigationForRole } from '../../router/routes.config';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../utils/roles';
import { FleetOpsLogo } from './FleetOpsLogo';
import { SidebarNotificationsBell } from './SidebarNotificationsBell';

interface SidebarProps {
  desktopOpen: boolean;
  onToggleDesktop: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  desktopOpen,
  onToggleDesktop,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { session, logout } = useAuth();
  if (!session) return null;

  const items = getNavigationForRole(session.role);
  const grouped = items.reduce<Record<string, typeof items>>((acc, item) => {
    if (!acc[item.section]) acc[item.section] = [];
    acc[item.section].push(item);
    return acc;
  }, {});

  const content = (
    <div className="flex h-full flex-col justify-between bg-[#0F172A] text-slate-300">
      <div className="sidebar-scroll min-h-0 flex-1 overflow-y-auto">
        <div className="flex h-14 items-center justify-between border-b border-slate-800 px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <FleetOpsLogo className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-white" translate="no">
                FleetOps
              </p>
              <p className="truncate text-[11px] text-slate-400" translate="no">
                FleetCorp S.A.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleDesktop}
            aria-label="Ocultar barra lateral"
            title="Ocultar menú lateral"
            className="hidden rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 lg:inline-flex cursor-pointer"
          >
            <FiChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar menú de navegación"
            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden cursor-pointer"
          >
            <FiX className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Navegación principal" className="space-y-5 px-3 py-4">
          {Object.entries(grouped).map(([section, navItems]) => (
            <div key={section}>
              <p className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                {section}
              </p>
              <ul className="space-y-0.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        onClick={onCloseMobile}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 rounded-md border-l-2 px-2.5 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                            isActive
                              ? 'border-l-emerald-500 bg-slate-800/80 text-white'
                              : 'border-l-transparent text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      {session.role === 'FLEET_ADMIN' || session.role === 'MANAGEMENT' ? (
        <SidebarNotificationsBell onNavigate={onCloseMobile} />
      ) : null}

      <div className="border-t border-slate-800 px-4 py-3.5">
        <div className="mb-2.5 min-w-0">
          <p className="truncate text-xs font-medium text-white">{session.username}</p>
          <p className="truncate text-[11px] text-slate-400">{getRoleLabel(session.role)}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
        >
          <FiLogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        aria-hidden={!desktopOpen}
        className={`fixed top-0 left-0 z-40 hidden h-screen w-60 transition-transform duration-200 lg:block ${
          desktopOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {content}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-white/25 backdrop-blur-[3px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-screen w-64 max-w-[82vw]">{content}</aside>
        </div>
      ) : null}
    </>
  );
}
