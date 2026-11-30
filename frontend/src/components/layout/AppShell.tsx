import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="skyvanta-app relative flex min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 bg-sky-glow opacity-70" aria-hidden="true" />
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="relative flex min-w-0 flex-1 flex-col lg:pl-[268px]">
        <TopBar onOpenMenu={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
        <footer className="border-t border-border/40 px-6 py-4 text-center text-[11px] text-muted-foreground/70">
          SKYVANTA Weather Intelligence · Live data from Open-Meteo · Forecasts contain uncertainty · Not an official warning service
        </footer>
      </div>
    </div>
  );
}
