import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <div className="skyvanta-app relative flex min-h-screen min-w-0 bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 bg-sky-glow opacity-70" aria-hidden="true" />
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="relative flex min-h-screen min-w-0 flex-1 flex-col lg:pl-[268px]">
        <TopBar onOpenMenu={() => setMobileOpen(true)} />
        <main id="main-content" className="mx-auto w-full max-w-[1600px] min-w-0 flex-1 px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
          <Outlet />
        </main>
        <footer className="border-t border-border/40 px-4 py-4 text-center text-[11px] leading-relaxed text-muted-foreground/70 sm:px-6">
          SKYVANTA Weather Intelligence · Live data from Open-Meteo · Forecasts contain uncertainty · Not an official warning service
        </footer>
      </div>
    </div>
  );
}
