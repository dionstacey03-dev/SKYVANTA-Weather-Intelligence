import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { SkyvantaLogo } from '@/components/brand/SkyvantaLogo';
import { NAV_SECTIONS } from '@/config/navigation';
import { cn } from '@/lib/cn';

interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ mobileOpen = false, onClose }: SidebarProps) {
  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm lg:hidden" onClick={onClose} aria-hidden="true" />}
      <motion.aside
        initial={false}
        animate={{ x: mobileOpen ? 0 : undefined }}
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col border-r border-border/60 bg-background/95 backdrop-blur-2xl transition-transform duration-300 lg:translate-x-0',
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full',
        )}
        aria-label="Primary navigation"
      >
        <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-border/50 px-5">
          <NavLink to="/dashboard" onClick={onClose}><SkyvantaLogo /></NavLink>
          <button className="rounded-lg p-2 text-muted-foreground hover:bg-accent lg:hidden" onClick={onClose} aria-label="Close navigation"><X className="h-5 w-5" /></button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title}>
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground/70">{section.title}</p>
              <div className="space-y-1">
                {section.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={onClose}
                    className={({ isActive }) => cn(
                      'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                      isActive ? 'bg-primary/10 text-primary shadow-[inset_2px_0_0_0_hsl(var(--primary))]' : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                    )}
                  >
                    <item.icon className="h-4 w-4 shrink-0 transition-transform group-hover:scale-110" />
                    <span className="truncate">{item.label}</span>
                    {item.path === '/ai' && <Sparkles className="ml-auto h-3 w-3 text-violet-400" />}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="m-3 rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/10 to-violet-500/5 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-primary"><Sparkles className="h-3.5 w-3.5" /> SKYVANTA Predict</div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">Forecasts sourced from Open-Meteo models. Uncertainty increases with lead time.</p>
        </div>
      </motion.aside>
    </>
  );
}
