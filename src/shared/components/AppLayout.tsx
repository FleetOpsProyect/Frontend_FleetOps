import { useState, type ReactNode } from 'react';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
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

      <div
        className={`flex min-h-screen min-w-0 flex-col transition-[padding-left] duration-200 ${
          desktopSidebarOpen ? 'lg:pl-60' : 'lg:pl-0'
        }`}
      >
        <Navbar
          desktopSidebarOpen={desktopSidebarOpen}
          onToggleDesktopSidebar={() => setDesktopSidebarOpen((prev) => !prev)}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main
          id="contenido-principal"
          className="fleet-fade-in mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-6"
        >
          {children}
        </main>
        <Footer />
      </div>
    </div>
  );
}
