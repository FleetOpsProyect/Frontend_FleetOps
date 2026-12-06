import { useState, type ReactNode } from 'react';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900">
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-[#0F172A] focus:px-3 focus:py-2 focus:text-xs focus:text-white"
      >
        Ir al contenido principal
      </a>

      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onOpenMobileMenu={() => setMobileOpen(true)} />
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
