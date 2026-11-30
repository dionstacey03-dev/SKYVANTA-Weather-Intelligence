import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { relativeTime } from '@/utils/format';
import type { AlertItem } from '@/types/weather';
import { cn } from '@/lib/cn';

const SEVERITY: Record<AlertItem['severity'], string> = {
  extreme: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
  severe: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  moderate: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  minor: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  info: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
};

const SOURCE_LABEL: Record<AlertItem['source_type'], string> = {
  official: 'Official warning',
  provider: 'Provider notice',
  derived: 'SKYVANTA threshold check',
};

export function AlertsPanel({ alerts, note, compact = false }: { alerts: AlertItem[]; note?: string; compact?: boolean }) {
  if (alerts.length === 0) {
    return (
      <Card className="border-emerald-500/20 bg-emerald-500/[0.03]">
        <CardContent className="flex items-center gap-3 p-5">
          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
          <div>
            <p className="text-sm font-medium">No threshold alerts triggered</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Live values are below your configured alert thresholds. This is not an official all-clear.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn('space-y-3', compact && 'max-h-[400px] overflow-y-auto pr-1')}>
      {alerts.map((alert) => (
        <Card key={alert.id} className={cn('border-l-2', SEVERITY[alert.severity].split(' ')[2]?.replace('border-', 'border-l-'))}>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-3">
                <AlertTriangle className={cn('mt-0.5 h-4 w-4', alert.severity === 'extreme' || alert.severity === 'severe' ? 'text-rose-400' : 'text-amber-400')} />
                <div>
                  <CardTitle className="text-sm">{alert.title}</CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">{alert.location_name} · {relativeTime(alert.issued_at)}</p>
                </div>
              </div>
              <div className="flex gap-1.5">
                <Badge className={cn('capitalize', SEVERITY[alert.severity])}>{alert.severity}</Badge>
                <Badge variant={alert.source_type === 'official' ? 'success' : 'outline'}><ShieldCheck className="h-3 w-3" />{SOURCE_LABEL[alert.source_type]}</Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-muted-foreground">{alert.description}</p>
            <p className="mt-3 text-[11px] text-muted-foreground/70">Source: {alert.source_name}{alert.expires_at ? ` · Expires ${new Date(alert.expires_at).toLocaleString()}` : ''}</p>
          </CardContent>
        </Card>
      ))}
      {note && <p className="px-1 text-[11px] leading-relaxed text-muted-foreground/70">{note}</p>}
    </div>
  );
}
