import { useState, type ReactNode } from 'react';
import { FiMenu, FiSidebar } from 'react-icons/fi';
import { Footer } from './Footer';
import { Sidebar } from './Sidebar';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F8FAFC] text-slate-900">
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-[#0F172A] focus:px-3 focus:py-2 focus:text-xs focus:text-white"
      >
        Ir al contenido principal
      </a>

      <Sidebar
        desktopOpen={desktopSidebarOpen}
        onToggleDesktop={() => setDesktopSidebarOpen((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Botón discreto para abrir menú en móvil */}
      {!mobileOpen ? (
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menú lateral"
          className="fixed top-3.5 left-3.5 z-20 inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 lg:hidden cursor-pointer"
        >
          <FiMenu className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}

      {/* Botón discreto para reabrir barra lateral en escritorio cuando está oculta */}
      {!desktopSidebarOpen ? (
        <button
          type="button"
          onClick={() => setDesktopSidebarOpen(true)}
          aria-label="Mostrar barra lateral"
          title="Mostrar menú lateral"
          className="fixed top-4 left-4 z-20 hidden h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 lg:inline-flex cursor-pointer"
        >
          <FiSidebar className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}

      <div
        className={`flex min-h-screen min-w-0 flex-col transition-[padding-left] duration-200 ${
          desktopSidebarOpen ? 'lg:pl-60' : 'lg:pl-12'
        }`}
      >
        <main
          id="contenido-principal"
          className="fleet-fade-in mx-auto w-full max-w-7xl flex-1 px-4 pt-16 pb-6 lg:px-6 lg:pt-6"
        >
          {children}
        </main>
        <Footer />
      </div>
    </div>
  );
}
