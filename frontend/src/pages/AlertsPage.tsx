import { useState } from 'react';
import { BellRing, Info, ShieldAlert, ShieldCheck } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, LoadingState } from '@/components/common/StateViews';
import { AlertsPanel } from '@/components/weather/AlertsPanel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { useAlerts } from '@/hooks/useWeather';
import { useLocations } from '@/context/LocationContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { authService } from '@/services/authService';
import { errorMessage } from '@/services/api';
import { locationLabel } from '@/utils/format';
import type { UserPreferences } from '@/types/weather';
import { Link } from 'react-router-dom';

const PREFERENCE_ROWS: Array<{ key: keyof UserPreferences; label: string; description: string }> = [
  { key: 'alert_heavy_rain', label: 'Heavy rainfall', description: 'High precipitation forecast in the next 24 hours' },
  { key: 'alert_strong_wind', label: 'Strong winds', description: 'Sustained wind above safe comfort thresholds' },
  { key: 'alert_high_temperature', label: 'High temperature', description: 'Hot conditions that may affect outdoor plans' },
  { key: 'alert_high_uv', label: 'High UV index', description: 'UV index of 6 or above during daylight' },
  { key: 'alert_poor_air', label: 'Poor air quality', description: 'Elevated European AQI values' },
];

export default function AlertsPage() {
  const { location } = useLocations();
  const { user } = useAuth();
  const { toast } = useToast();
  const query = useAlerts(location);
  const [prefs, setPrefs] = useState<Partial<UserPreferences>>({});

  if (query.isPending) return <LoadingState label="Checking alert thresholds…" />;
  if (query.isError) return <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />;

  const toggle = async (key: keyof UserPreferences, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    if (!user) { toast.info('Preferences saved for this session — sign in to sync them'); return; }
    try {
      await authService.updatePreferences({ [key]: value });
      toast.success('Alert preference updated');
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Weather alert system"
        title="Alerts & warnings"
        description={`Threshold-based notifications derived from live provider data for ${locationLabel(location.name, location.admin1, location.country)}.`}
        badge={query.data?.official_warnings_available ? 'Official feed connected' : 'Derived alerts only'}
        actions={<Button asChild variant="outline" size="sm"><Link to="/settings">Alert settings →</Link></Button>}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4"><div className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldAlert className="h-4 w-4 text-amber-400" />Active alerts</div><div className="mt-2 font-display text-3xl font-bold">{query.data?.alerts.length ?? 0}</div></Card>
        <Card className="p-4"><div className="flex items-center gap-2 text-xs text-muted-foreground"><BellRing className="h-4 w-4 text-primary" />Alert kinds monitored</div><div className="mt-2 font-display text-3xl font-bold">{PREFERENCE_ROWS.length + 1}</div></Card>
        <Card className="p-4"><div className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 text-emerald-400" />Official warnings</div><div className="mt-2 font-display text-xl font-semibold">{query.data?.official_warnings_available ? 'Connected' : 'Not configured'}</div></Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <h2 className="font-display text-base font-semibold">Current alerts</h2>
          <AlertsPanel alerts={query.data?.alerts ?? []} note={query.data?.note} />
        </div>
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Alert preferences</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {PREFERENCE_ROWS.map((row) => (
                <label key={String(row.key)} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border/60 bg-muted/20 p-3">
                  <span><span className="block text-sm font-medium">{row.label}</span><span className="block text-[11px] text-muted-foreground">{row.description}</span></span>
                  <Switch checked={(prefs[row.key] as boolean | undefined) ?? true} onCheckedChange={(value) => void toggle(row.key, value)} aria-label={row.label} />
                </label>
              ))}
              {!user && <Badge variant="outline">Sign in to sync preferences across devices</Badge>}
            </CardContent>
          </Card>
          <div className="flex gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs leading-relaxed text-amber-200/80"><Info className="mt-0.5 h-4 w-4 shrink-0" /><p>SKYVANTA threshold checks are interpretations of provider data. They are not official government warnings. For severe weather decisions, contact your national meteorological service.</p></div>
        </div>
      </div>
    </div>
  );
}
