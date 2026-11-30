import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';

interface MetricCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  detail?: string;
  tone?: 'cyan' | 'violet' | 'amber' | 'emerald' | 'rose';
  className?: string;
}

const TONES = {
  cyan: 'text-cyan-300 bg-cyan-400/10 border-cyan-400/20',
  violet: 'text-violet-300 bg-violet-400/10 border-violet-400/20',
  amber: 'text-amber-300 bg-amber-400/10 border-amber-400/20',
  emerald: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/20',
  rose: 'text-rose-300 bg-rose-400/10 border-rose-400/20',
};

export function MetricCard({ icon: Icon, label, value, detail, tone = 'cyan', className }: MetricCardProps) {
  return (
    <Card className={cn('group p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30', className)}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className={cn('rounded-lg border p-1.5', TONES[tone])}><Icon className="h-3.5 w-3.5" /></span>
      </div>
      <div className="mt-4 font-display text-2xl font-semibold tracking-tight">{value}</div>
      {detail && <div className="mt-1 truncate text-[11px] text-muted-foreground">{detail}</div>}
    </Card>
  );
}
