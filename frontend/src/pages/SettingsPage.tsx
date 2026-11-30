import { useEffect, useState } from 'react';
import { Bell, Gauge, Moon, Palette, Sun, Thermometer } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSettings, type Theme } from '@/context/SettingsContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { authService } from '@/services/authService';
import { errorMessage } from '@/services/api';
import type { UserPreferences } from '@/types/weather';

export default function SettingsPage() {
  const { theme, setTheme, units, setUnits } = useSettings();
  const { user } = useAuth();
  const { toast } = useToast();
  const [alerts, setAlerts] = useState<Partial<UserPreferences>>({});

  useEffect(() => {
    if (!user) return;
    void authService.preferences().then(setAlerts).catch(() => undefined);
  }, [user]);

  const persist = async (data: Partial<UserPreferences>) => {
    if (!user) { toast.info('Saved for this session — sign in to sync preferences'); return; }
    try { await authService.updatePreferences(data); toast.success('Preferences synced'); }
    catch (error) { toast.error(errorMessage(error)); }
  };

  const toggleAlert = (key: keyof UserPreferences, value: boolean) => {
    setAlerts((current) => ({ ...current, [key]: value }));
    void persist({ [key]: value });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Personalisation"
        title="Settings"
        description="Choose how SKYVANTA displays weather and which conditions should notify you."
        badge={user ? 'Synced to account' : 'Local device'}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Thermometer className="h-4 w-4 text-primary" />Units & measurements</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {[
              { key: 'temperature_unit' as const, label: 'Temperature', options: [['celsius', 'Celsius (°C)'], ['fahrenheit', 'Fahrenheit (°F)']] },
              { key: 'wind_unit' as const, label: 'Wind speed', options: [['kmh', 'km/h'], ['mph', 'mph'], ['ms', 'm/s']] },
              { key: 'pressure_unit' as const, label: 'Pressure', options: [['hpa', 'hPa'], ['inhg', 'inHg'], ['mmhg', 'mmHg']] },
              { key: 'precipitation_unit' as const, label: 'Precipitation', options: [['mm', 'Millimetres'], ['inch', 'Inches']] },
            ].map((row) => (
              <div key={row.key} className="flex items-center justify-between gap-4">
                <span className="text-sm">{row.label}</span>
                <Select value={String(units[row.key])} onValueChange={(value) => {
                  setUnits({ [row.key]: value });
                  void persist({ [row.key]: value } as Partial<UserPreferences>);
                }}>
                  <SelectTrigger className="w-[170px]"><SelectValue /></SelectTrigger>
                  <SelectContent>{row.options.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            ))}
            <p className="text-[11px] text-muted-foreground">Conversions are applied to displayed values only; provider data is stored in canonical metric units.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Palette className="h-4 w-4 text-violet-400" />Appearance</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {([['dark', Moon, 'Midnight navy (default)'], ['light', Sun, 'Daylight'], ['system', Gauge, 'Follow system']] as Array<[Theme, typeof Moon, string]>).map(([value, Icon, label]) => (
              <button key={value} onClick={() => { setTheme(value); void persist({ theme: value }); }} className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm transition ${theme === value ? 'border-primary/50 bg-primary/10' : 'border-border/60 bg-muted/20 hover:border-primary/30'}`}>
                <Icon className="h-4 w-4 text-primary" /><span className="flex-1">{label}</span>{theme === value && <Badge>Active</Badge>}
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="flex items-center gap-2"><Bell className="h-4 w-4 text-amber-400" />Alert preferences</CardTitle></CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {[
              { key: 'notifications_enabled' as const, label: 'Enable notifications', description: 'Show threshold alerts in the notification centre' },
              { key: 'alert_email' as const, label: 'Email alerts', description: 'Requires SMTP configuration on the server' },
              { key: 'alert_heavy_rain' as const, label: 'Heavy rainfall', description: 'Elevated precipitation forecast' },
              { key: 'alert_strong_wind' as const, label: 'Strong wind', description: 'High sustained wind speed' },
              { key: 'alert_high_temperature' as const, label: 'High temperature', description: 'Hot conditions ahead' },
              { key: 'alert_high_uv' as const, label: 'High UV', description: 'UV index of 6 or above' },
              { key: 'alert_poor_air' as const, label: 'Poor air quality', description: 'Elevated AQI values' },
            ].map((row) => (
              <label key={row.key} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border/60 bg-muted/20 p-3">
                <span><span className="block text-sm font-medium">{row.label}</span><span className="block text-[11px] text-muted-foreground">{row.description}</span></span>
                <Switch checked={(alerts[row.key] as boolean | undefined) ?? true} onCheckedChange={(value) => toggleAlert(row.key, value)} aria-label={row.label} />
              </label>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
