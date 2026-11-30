import { useQueryClient } from '@tanstack/react-query';
import { Cloud, Droplets, Eye, Gauge, Sun, Thermometer, Waves, Wind } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, LoadingState } from '@/components/common/StateViews';
import { CurrentHero } from '@/components/weather/CurrentHero';
import { MetricCard } from '@/components/weather/MetricCard';
import { HourlyStrip } from '@/components/weather/HourlyStrip';
import { AirQualityCard } from '@/components/weather/AirQualityCard';
import { AlertsPanel } from '@/components/weather/AlertsPanel';
import { ActivityRecommendations } from '@/components/weather/ActivityRecommendations';
import { HourlyTemperatureChart } from '@/components/weather/WeatherCharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAlerts, useHourly, useInsights, useWeather } from '@/hooks/useWeather';
import { useLocations } from '@/context/LocationContext';
import { useSettings } from '@/context/SettingsContext';
import { errorMessage } from '@/services/api';
import { compassDirection, uvCategory } from '@/utils/conditions';
import { formatPrecipitation, formatPressure, formatTemperature, formatVisibility, formatWind } from '@/utils/units';
import { formatLocalTime, locationLabel } from '@/utils/format';
import { Link } from 'react-router-dom';

export default function DashboardPage() {
  const { location } = useLocations();
  const { units } = useSettings();
  const queryClient = useQueryClient();
  const weather = useWeather(location);
  const hourly = useHourly(location, 24);
  const alerts = useAlerts(location);
  const insights = useInsights(location);

  const refresh = () => {
    void Promise.all([
      queryClient.invalidateQueries({ queryKey: ['skyvanta', 'weather', 'current', location.latitude, location.longitude] }),
      queryClient.invalidateQueries({ queryKey: ['skyvanta', 'weather', 'hourly', location.latitude, location.longitude] }),
      queryClient.invalidateQueries({ queryKey: ['skyvanta', 'weather', 'alerts', location.latitude, location.longitude] }),
    ]);
  };

  if (weather.isPending) return <LoadingState label="Assembling your SKYVANTA dashboard…" />;
  if (weather.isError || !weather.data) return <ErrorState message={errorMessage(weather.error)} onRetry={() => void weather.refetch()} />;

  const { current, air_quality, source } = weather.data;
  const uv = uvCategory(current.uv_index);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="SKYVANTA Nexus · Live conditions"
        title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}`}
        description={`Live atmospheric intelligence for ${locationLabel(location.name, location.admin1, location.country)}.`}
        badge={source.stale ? 'Cached data' : 'Live data'}
        actions={<Button asChild variant="outline" size="sm"><Link to="/forecast">Open SKYVANTA Predict →</Link></Button>}
      />

      <CurrentHero location={location} current={current} refreshing={weather.isFetching} onRefresh={refresh} />

      <section aria-label="Current conditions detail">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">Conditions in detail</h2>
          <span className="text-[11px] text-muted-foreground">Observed at {formatLocalTime(current.time, location.timezone, true)}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          <MetricCard icon={Thermometer} label="Feels like" value={formatTemperature(current.apparent_temperature, units)} detail={current.apparent_temperature != null && current.apparent_temperature > current.temperature ? 'Warmer than air temperature' : current.apparent_temperature != null ? 'Cooler than air temperature' : 'Unavailable'} tone="amber" />
          <MetricCard icon={Droplets} label="Humidity" value={current.humidity == null ? '—' : `${Math.round(current.humidity)}%`} detail={`Dew point ${formatTemperature(current.dew_point, units)}`} />
          <MetricCard icon={Wind} label="Wind" value={formatWind(current.wind_speed, units)} detail={`From ${compassDirection(current.wind_direction)}`} tone="violet" />
          <MetricCard icon={Gauge} label="Pressure" value={formatPressure(current.pressure, units)} detail="Atmospheric, sea-level adjusted" tone="emerald" />
          <MetricCard icon={Eye} label="Visibility" value={formatVisibility(current.visibility, units)} detail="Horizontal visibility" />
          <MetricCard icon={Cloud} label="Cloud cover" value={current.cloud_cover == null ? '—' : `${Math.round(current.cloud_cover)}%`} detail="Sky obscured by clouds" tone="violet" />
          <MetricCard icon={Sun} label="UV index" value={current.uv_index == null ? '—' : current.uv_index.toFixed(1)} detail={uv.label} tone="amber" />
          <MetricCard icon={Waves} label="Precipitation" value={formatPrecipitation(current.precipitation, units)} detail="Current model estimate" tone="rose" />
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div><CardTitle>Next 24 hours</CardTitle><p className="mt-1 text-xs text-muted-foreground">Hourly model forecast · uncertainty grows with time</p></div>
              <Button asChild variant="ghost" size="sm"><Link to="/forecast">Full forecast →</Link></Button>
            </CardHeader>
            <CardContent>{hourly.data ? <HourlyStrip hours={hourly.data.hourly.slice(0, 24)} timeZone={location.timezone} /> : <p className="py-8 text-center text-sm text-muted-foreground">Hourly forecast unavailable.</p>}</CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Temperature trend</CardTitle></CardHeader>
            <CardContent>{hourly.data ? <HourlyTemperatureChart hourly={hourly.data.hourly.slice(0, 24)} timeZone={location.timezone} /> : <p className="py-8 text-center text-sm text-muted-foreground">Chart data unavailable.</p>}</CardContent>
          </Card>
        </div>
        <div className="space-y-5">
          <AirQualityCard data={air_quality} />
          {insights.data && <ActivityRecommendations insights={insights.data} />}
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div><CardTitle>Active weather alerts</CardTitle><p className="mt-1 text-xs text-muted-foreground">Threshold checks on live data + official warnings where configured</p></div>
          <Button asChild variant="ghost" size="sm"><Link to="/alerts">Manage alerts →</Link></Button>
        </CardHeader>
        <CardContent>{alerts.data ? <AlertsPanel alerts={alerts.data.alerts.slice(0, 3)} note={alerts.data.note} compact /> : <p className="py-6 text-center text-sm text-muted-foreground">Alerts unavailable.</p>}</CardContent>
      </Card>
    </div>
  );
}
