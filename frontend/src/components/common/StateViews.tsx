import { AlertTriangle, CloudOff, Inbox, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/cn';

export function LoadingState({ className, label = 'Reading atmospheric data…' }: { className?: string; label?: string }) {
  return (
    <div className={cn('space-y-4', className)} role="status" aria-live="polite">
      <div className="flex items-center gap-2 text-sm text-muted-foreground"><RefreshCw className="h-4 w-4 animate-spin" />{label}</div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-32" />)}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Card className="border-rose-500/25 bg-rose-500/[0.04] p-8 text-center" role="alert">
      <CloudOff className="mx-auto mb-4 h-10 w-10 text-rose-400" />
      <h3 className="font-display text-lg font-semibold">Weather data unavailable</h3>
      <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">{message}</p>
      {onRetry && <Button className="mt-5" variant="outline" onClick={onRetry}><RefreshCw className="h-4 w-4" />Try again</Button>}
    </Card>
  );
}

export function EmptyState({ title, description, icon: Icon = Inbox, action }: { title: string; description: string; icon?: typeof Inbox; action?: React.ReactNode }) {
  return (
    <Card className="flex flex-col items-center justify-center p-10 text-center">
      <div className="mb-4 rounded-2xl border border-border bg-muted/30 p-4"><Icon className="h-7 w-7 text-muted-foreground" /></div>
      <h3 className="font-display text-base font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}

export function InlineError({ message }: { message: string }) {
  return <div className="flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"><AlertTriangle className="h-3.5 w-3.5 shrink-0" />{message}</div>;
}
