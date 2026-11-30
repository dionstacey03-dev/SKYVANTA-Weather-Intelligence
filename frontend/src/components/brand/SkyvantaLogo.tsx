import { cn } from '@/lib/cn';

interface SkyvantaLogoProps {
  compact?: boolean;
  className?: string;
}

/** Original SKYVANTA mark: horizon arc, atmosphere field and intelligence beacon. */
export function SkyvantaLogo({ compact = false, className }: SkyvantaLogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)} aria-label="SKYVANTA Weather Intelligence">
      <svg viewBox="0 0 48 48" className="h-9 w-9 shrink-0" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="sv-arc" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
          <radialGradient id="sv-glow">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity=".45" />
            <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="24" cy="23" r="21" fill="url(#sv-glow)" />
        <path d="M8 31a16 16 0 0 1 32 0" fill="none" stroke="url(#sv-arc)" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M12 35h24" stroke="currentColor" strokeOpacity=".8" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="24" cy="11" r="3" fill="currentColor" />
        <path d="M24 26l3-5h-6z" fill="#22D3EE" />
      </svg>
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-[17px] font-bold tracking-[0.2em] text-foreground">SKYVANTA</div>
          <div className="mt-1 text-[9px] font-medium uppercase tracking-[0.28em] text-primary/80">Weather Intelligence</div>
        </div>
      )}
    </div>
  );
}
