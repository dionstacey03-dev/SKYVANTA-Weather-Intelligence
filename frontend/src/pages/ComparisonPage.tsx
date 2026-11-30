import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/StateViews';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LocationSearch } from '@/components/common/LocationSearch';
import { Badge } from '@/components/ui/badge';
import { useLocations } from '@/context/LocationContext';
import { useSettings } from '@/context/SettingsContext';
import { weatherService } from '@/services/weatherService';
import { errorMessage } from '@/services/api';
import { formatPrecipitation, formatTemperature, formatWind } from '@/utils/units';
import { formatPercent, locationLabel } from '@/utils/format';
import { conditionLabel } from '@/utils/conditions';
import type { GeoLocation } from '@/types/weather';

export default function ComparisonPage() {
  const { location, savedLocations } = useLocations();
  const { units } = useSettings();
  const [locations, setLocations] = useState<GeoLocation[]>([location]);

  const query = useQuery({
    queryKey: ['skyvanta', 'comparison', locations.map((loc) => `${loc.latitude},${loc.longitude}`).join('|')],
    queryFn: () => weatherService.compare(locations),
    enabled: locations.length >= 2,
    staleTime: 5 * 60 * 1000,
  });

  const add = (loc: GeoLocation) => {
    setLocations((current) => current.some((item) => Math.abs(item.latitude - loc.latitude) < 0.001 && Math.abs(item.longitude - loc.longitude) < 0.001) ? current : [...current.slice(-4), loc]);
  };

  const chartData = (query.data ?? []).map((item) => ({
    name: item.location.name,
    temp: item.current ? (units.temperature_unit === 'fahrenheit' ? item.current.temperature * 9 / 5 + 32 : item.current.temperature) : 0,
    humidity: item.current?.humidity ?? 0,
    wind: item.current?.wind_speed ?? 0,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow=" comparative intelligence"
        title="Weather comparison"
        description="Compare real current conditions across up to five locations."
        badge="Live data"
      />

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="max-w-xl"><LocationSearch placeholder="Add a city to compare…" onSelect={add} showGeolocation={false} /></div>
          <div className="flex flex-wrap gap-2">
            {locations.map((loc, index) => (
              <Badge key={`${loc.latitude}-${loc.longitude}-${index}`} variant="secondary" className="gap-2 py-1.5">
                {loc.name}
                {locations.length > 1 && <button aria-label={`Remove ${loc.name}`} onClick={() => setLocations((current) => current.filter((_, i) => i !== index))}><Trash2 className="h-3 w-3" /></button>}
              </Badge>
            ))}
          </div>
          {savedLocations.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-border/50 pt-3">
              <span className="text-[11px] text-muted-foreground">Saved:</span>
              {savedLocations.slice(0, 8).map((item) => (
                <Button key={item.id} size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => add(item.location)}><Plus className="h-3 w-3" />{item.location.name}</Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {locations.length < 2 ? (
        <EmptyState title="Add another location" description="Comparison needs at least two locations. Search for a city or choose one of your saved places." icon={Plus} />
      ) : query.isPending ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Fetching live conditions for {locations.length} locations…</p>
      ) : query.isError ? (
        <p className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-4 text-sm text-rose-300">{errorMessage(query.error)}</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {query.data?.map((item, index) => (
              <Card key={`${item.location.latitude}-${index}`}>
                <CardHeader><CardTitle>{item.location.name}</CardTitle><p className="text-xs text-muted-foreground">{locationLabel(item.location.name, item.location.admin1, item.location.country)}</p></CardHeader>
                <CardContent className="space-y-3">
                  {item.current ? (
                    <>
                      <div className="font-display text-4xl font-bold">{formatTemperature(item.current.temperature, units)}</div>
                      <div className="text-sm text-muted-foreground">{conditionLabel(item.current.weather_code)} · feels {formatTemperature(item.current.apparent_temperature, units)}</div>
                      <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                        <div className="rounded-lg bg-muted/30 p-2"><span className="block text-muted-foreground">Humidity</span>{formatPercent(item.current.humidity)}</div>
                        <div className="rounded-lg bg-muted/30 p-2"><span className="block text-muted-foreground">Wind</span>{formatWind(item.current.wind_speed, units)}</div>
                        <div className="rounded-lg bg-muted/30 p-2"><span className="block text-muted-foreground">Rain</span>{formatPrecipitation(item.current.precipitation, units)}</div>
                        <div className="rounded-lg bg-muted/30 p-2"><span className="block text-muted-foreground">UV index</span>{item.current.uv_index == null ? '—' : item.current.uv_index.toFixed(1)}</div>
                      </div>
                    </>
                  ) : <p className="text-sm text-rose-300">{item.error ?? 'Data unavailable for this location.'}</p>}
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader><CardTitle>Normalised comparison</CardTitle><p className="text-xs text-muted-foreground">Temperature in {units.temperature_unit === 'fahrenheit' ? '°F' : '°C'}, humidity in %, wind in km/h (canonical provider units)</p></CardHeader>
            <CardContent>
              <div className="h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 6" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 12, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="temp" name="Temperature" fill="#22D3EE" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="humidity" name="Humidity" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="wind" name="Wind (km/h)" fill="#34D399" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
