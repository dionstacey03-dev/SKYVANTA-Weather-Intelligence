import { Database, Clock3 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { relativeTime } from '@/utils/format';
import type { DataSource } from '@/types/weather';

export function SourceNote({ source, note, className }: { source: DataSource | null | undefined; note?: string; className?: string }) {
  if (!source) return null;
  return (
    <div className={`flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground ${className ?? ''}`}>
      <Database className="h-3 w-3" />
      <span>Source: {source.provider}</span>
      <span aria-hidden="true">·</span>
      <Clock3 className="h-3 w-3" />
      <span>Updated {relativeTime(source.updated_at)}</span>
      {source.stale && <Badge variant="warning">Cached / possibly outdated</Badge>}
      {note && <span className="w-full text-muted-foreground/70">{note}</span>}
    </div>
  );
}
