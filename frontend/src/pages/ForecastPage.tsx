import { useEffect, useState } from 'react';
import { AlertCircle, ArrowDownRight, ArrowUpRight, Info } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, LoadingState } from '@/components/common/StateViews';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { HourlyStrip } from '@/components/weather/HourlyStrip';
import { ForecastTable } from '@/components/weather/ForecastTable';
import { ActivityRecommendations } from '@/components/weather/ActivityRecommendations';
import { DailyTemperatureChart, HourlyTemperatureChart, PrecipitationChart, UVChart, WindHumidityChart } from '@/components/weather/WeatherCharts';
import { SourceNote } from '@/components/weather/SourceNote';
import { useDaily, useHourly, useInsights, useWeather } from '@/hooks/useWeather';
import { useLocations } from '@/context/LocationContext';
import { useSettings } from '@/context/SettingsContext';
import { errorMessage } from '@/services/api';
import { formatTemperature } from '@/utils/units';
import { formatPercent, locationLabel } from '@/utils/format';
import type { DailyPoint } from '@/types/weather';

export default function ForecastPage() {
  const { location } = useLocations();
  const { units } = useSettings();
  const weather = useWeather(location);
  const hourly24 = useHourly(location, 24);
  const hourly48 = useHourly(location, 48);
  const daily14 = useDaily(location, 14);
  const insights = useInsights(location);
  const [delta, setDelta] = useState<number | null>(null);

  const key = `skyvanta.forecast.${location.latitude.toFixed(2)}.${location.longitude.toFixed(2)}`;
  useEffect(() => {
    if (!daily14.data?.daily.length) return;
    const previous = sessionStorage.getItem(key);
    if (previous) {
      try {
        const parsed = JSON.parse(previous) as DailyPoint[];
        if (parsed[0] && daily14.data.daily[0]) setDelta(Number((daily14.data.daily[0].temperature_max - parsed[0].temperature_max).toFixed(1)));
      } catch { /* ignore malformed cache */ }
    }
    sessionStorage.setItem(key, JSON.stringify(daily14.data.daily));
  }, [daily14.data, key]);

  if (weather.isPending && hourly24.isPending) return <LoadingState label="Loading SKYVANTA Predict models…" />;
  if (weather.isError || hourly24.isError || daily14.isError) {
    return <ErrorState message={errorMessage(weather.error ?? hourly24.error ?? daily14.error)} onRetry={() => { void weather.refetch(); void hourly24.refetch(); void daily14.refetch(); }} />;
  }

  const hours = hourly48.data?.hourly ?? hourly24.data?.hourly ?? [];
  const days = daily14.data?.daily ?? weather.data?.daily ?? [];
  const warmest = days.slice(0, 7).reduce<DailyPoint | null>((best, day) => (!best || day.temperature_max > best.temperature_max ? day : best), null);
  const wettest = days.slice(0, 7)
    .filter((day): day is DailyPoint & { precipitation_probability: number } => day.precipitation_probability != null)
    .reduce<(DailyPoint & { precipitation_probability: number }) | null>((best, day) => (!best || day.precipitation_probability > best.precipitation_probability ? day : best), null);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="SKYVANTA Predict"
        title="Forecast intelligence"
        description={`Multi-horizon model guidance for ${locationLabel(location.name, location.admin1, location.country)}. Longer-range values are less certain.`}
        badge="Model forecast"
        actions={weather.data ? <SourceNote source={weather.data.source} note={`Generated ${new Date(weather.data.generated_at).toLocaleString()}`} /> : undefined}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4"><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Warmest day (7d)</div><div className="mt-2 font-display text-2xl font-semibold">{warmest ? formatTemperature(warmest.temperature_max, units) : '—'}</div><div className="mt-1 text-xs text-muted-foreground">{warmest?.date ?? 'No data'}</div></Card>
        <Card className="p-4"><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Highest rain chance (7d)</div><div className="mt-2 font-display text-2xl font-semibold">{wettest ? formatPercent(wettest.precipitation_probability) : '—'}</div><div className="mt-1 text-xs text-muted-foreground">{wettest?.date ?? 'No data'}</div></Card>
        <Card className="p-4">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Change vs previous update</div>
          <div className="mt-2 flex items-center gap-2 font-display text-2xl font-semibold">
            {delta == null ? '—' : delta === 0 ? 'No change' : <>{delta > 0 ? <ArrowUpRight className="h-5 w-5 text-rose-400" /> : <ArrowDownRight className="h-5 w-5 text-cyan-400" />}{Math.abs(delta).toFixed(1)}°</>}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">{delta == null ? 'Refresh after a forecast update to compare' : 'Tomorrow high, vs last loaded forecast'}</div>
        </Card>
      </div>

      <Tabs defaultValue="hourly">
        <TabsList>
          <TabsTrigger value="hourly">Hourly · 24/48h</TabsTrigger>
          <TabsTrigger value="daily">Daily · 7/14d</TabsTrigger>
          <TabsTrigger value="insights">Insights</TabsTrigger>
        </TabsList>

        <TabsContent value="hourly" className="space-y-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div><CardTitle>Next 48 hours</CardTitle><p className="mt-1 text-xs text-muted-foreground">Scroll horizontally for later hours</p></div>
              <Badge variant="outline">{hours.length} data points</Badge>
            </CardHeader>
            <CardContent>{hours.length ? <HourlyStrip hours={hours} timeZone={location.timezone} /> : <p className="py-8 text-center text-sm text-muted-foreground">No hourly data returned.</p>}</CardContent>
          </Card>
          <div className="grid gap-5 xl:grid-cols-2">
            <Card><CardHeader><CardTitle>Temperature & feels-like</CardTitle></CardHeader><CardContent>{hours.length ? <HourlyTemperatureChart hourly={hours} timeZone={location.timezone} /> : <p className="text-sm text-muted-foreground">Unavailable</p>}</CardContent></Card>
            <Card><CardHeader><CardTitle>Rain probability & precipitation</CardTitle></CardHeader><CardContent>{hours.length ? <PrecipitationChart hourly={hours} timeZone={location.timezone} /> : <p className="text-sm text-muted-foreground">Unavailable</p>}</CardContent></Card>
            <Card><CardHeader><CardTitle>Wind & humidity</CardTitle></CardHeader><CardContent>{hours.length ? <WindHumidityChart hourly={hours} timeZone={location.timezone} /> : <p className="text-sm text-muted-foreground">Unavailable</p>}</CardContent></Card>
            <Card><CardHeader><CardTitle>UV index</CardTitle></CardHeader><CardContent>{hours.length ? <UVChart hourly={hours} timeZone={location.timezone} /> : <p className="text-sm text-muted-foreground">Unavailable</p>}</CardContent></Card>
          </div>
        </TabsContent>

        <TabsContent value="daily" className="space-y-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div><CardTitle>14-day outlook</CardTitle><p className="mt-1 text-xs text-muted-foreground">Days beyond 7 carry substantially higher uncertainty</p></div>
              <Badge variant="warning">Uncertainty increases with lead time</Badge>
            </CardHeader>
            <CardContent><DailyTemperatureChart daily={days} units={units} /></CardContent>
          </Card>
          <Card><CardHeader><CardTitle>Daily breakdown</CardTitle></CardHeader><CardContent><ForecastTable days={days} timeZone={location.timezone} /></CardContent></Card>
        </TabsContent>

        <TabsContent value="insights">
          <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
            <Card>
              <CardHeader><CardTitle>Forecast summary</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {insights.data ? (
                  <>
                    <p className="font-display text-lg font-medium">{insights.data.headline}</p>
                    <ul className="space-y-2">{insights.data.insights.map((item) => <li key={item} className="flex gap-2 text-sm text-muted-foreground"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{item}</li>)}</ul>
                    <div className="flex gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-200/80"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{insights.data.uncertainty}</span></div>
                  </>
                ) : <p className="text-sm text-muted-foreground">Insights unavailable for this location.</p>}
              </CardContent>
            </Card>
            {insights.data && <ActivityRecommendations insights={insights.data} />}
          </div>
        </TabsContent>
      </Tabs>

      <div className="flex items-start gap-2 rounded-xl border border-border/60 bg-muted/20 p-4 text-xs leading-relaxed text-muted-foreground"><Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p>SKYVANTA Predict displays model output from Open-Meteo. It does not generate its own meteorological predictions. Precipitation probability is a model estimate, not a guarantee. For official severe-weather warnings, consult your national meteorological service.</p></div>
    </div>
  );
}
