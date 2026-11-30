import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarRange, Info, Plane, Sparkles } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { LocationSearch } from '@/components/common/LocationSearch';
import { WeatherIcon } from '@/components/weather/WeatherIcon';
import { SourceNote } from '@/components/weather/SourceNote';
import { useLocations } from '@/context/LocationContext';
import { useSettings } from '@/context/SettingsContext';
import { weatherService } from '@/services/weatherService';
import { errorMessage } from '@/services/api';
import { formatPrecipitation, formatTemperature } from '@/utils/units';
import { formatDateLabel, locationLabel } from '@/utils/format';
import { conditionLabel } from '@/utils/conditions';
import type { GeoLocation } from '@/types/weather';

export default function TravelPage() {
  const { location } = useLocations();
  const { units } = useSettings();
  const [destination, setDestination] = useState<GeoLocation>(location);
  const [start, setStart] = useState(new Date().toISOString().slice(0, 10));
  const [end, setEnd] = useState(new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10));
  const [submitted, setSubmitted] = useState(false);

  const query = useQuery({
    queryKey: ['skyvanta', 'travel', destination.latitude, destination.longitude, start, end],
    queryFn: () => weatherService.travel(destination, start, end),
    enabled: submitted && start <= end,
    staleTime: 10 * 60 * 1000,
  });

  const averageRain = query.data?.points.length ? query.data.points.reduce((sum, point) => sum + (point.precipitation_probability ?? 0), 0) / query.data.points.length : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Travel intelligence"
        title="Travel weather"
        description="Check destination conditions within the forecast window and plan around real model guidance."
        badge="Forecast only"
      />

      <Card>
        <CardContent className="grid gap-4 p-5 md:grid-cols-[1.4fr_1fr_1fr_auto] md:items-end">
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-muted-foreground">Destination</label>
            <LocationSearch showGeolocation={false} onSelect={(loc) => { setDestination(loc); setSubmitted(false); }} placeholder="Search destination city…" />
            <div className="mt-1.5 text-[11px] text-muted-foreground">{locationLabel(destination.name, destination.admin1, destination.country)}</div>
          </div>
          <div><label className="mb-1.5 block text-[11px] font-medium text-muted-foreground" htmlFor="travel-start">Departure</label><Input id="travel-start" type="date" value={start} onChange={(event) => setStart(event.target.value)} /></div>
          <div><label className="mb-1.5 block text-[11px] font-medium text-muted-foreground" htmlFor="travel-end">Return</label><Input id="travel-end" type="date" min={start} value={end} onChange={(event) => setEnd(event.target.value)} /></div>
          <Button onClick={() => setSubmitted(true)} disabled={start > end}><Plane className="h-4 w-4" />Plan trip</Button>
        </CardContent>
      </Card>

      {submitted && query.isPending && <p className="py-10 text-center text-sm text-muted-foreground">Checking forecast coverage for your travel dates…</p>}
      {submitted && query.isError && <Card className="border-rose-500/25 p-5 text-sm text-rose-300">{errorMessage(query.error)}</Card>}
      {query.data && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Card className="p-4"><div className="flex items-center gap-2 text-xs text-muted-foreground"><CalendarRange className="h-4 w-4 text-primary" />Forecast coverage</div><div className="mt-2 font-display text-xl font-semibold">{query.data.within_forecast_range ? 'Within 14-day window' : 'Partially outside window'}</div></Card>
            <Card className="p-4"><div className="text-xs text-muted-foreground">Days with data</div><div className="mt-2 font-display text-3xl font-bold">{query.data.points.length}</div></Card>
            <Card className="p-4"><div className="text-xs text-muted-foreground">Average rain chance</div><div className="mt-2 font-display text-3xl font-bold">{averageRain == null ? '—' : `${Math.round(averageRain)}%`}</div></Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Destination outlook</CardTitle><p className="text-xs text-muted-foreground">{destination.name} · {query.data.start_date} to {query.data.end_date}</p></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {query.data.points.map((point) => (
                <div key={point.date} className="rounded-2xl border border-border/60 bg-muted/20 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{formatDateLabel(point.date)}</span>
                    {point.weather_code != null && <WeatherIcon code={point.weather_code} size={34} animated={false} />}
                  </div>
                  <div className="mt-2 font-display text-2xl font-semibold">{point.temperature_max != null ? formatTemperature(point.temperature_max, units) : '—'} <span className="text-sm font-normal text-muted-foreground">{point.temperature_min != null ? formatTemperature(point.temperature_min, units) : ''}</span></div>
                  <div className="mt-1 text-xs text-muted-foreground">{point.weather_code != null ? conditionLabel(point.weather_code) : 'Condition unavailable'}</div>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground"><span>Rain {point.precipitation_probability != null ? `${Math.round(point.precipitation_probability)}%` : '—'}</span><span>{point.precipitation != null ? formatPrecipitation(point.precipitation, units) : ''}</span></div>
                </div>
              ))}
              {query.data.points.length === 0 && <p className="col-span-full py-8 text-center text-sm text-muted-foreground">No forecast data is available for these dates. Choose dates within the next 14 days.</p>}
            </CardContent>
          </Card>

          <Card className="border-violet-500/20 bg-violet-500/[0.04]">
            <CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-violet-400" />Planning guidance</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              {averageRain != null && <p>• Average precipitation chance across the trip is {Math.round(averageRain)}%. Pack accordingly and check closer to departure.</p>}
              {query.data.points.some((point) => (point.precipitation_probability ?? 0) > 60) && <p>• At least one day has a chances of rain above 60% — consider an indoor alternative.</p>}
              {!query.data.within_forecast_range && <p>• Some requested dates fall outside the 14-day model horizon and have no values.</p>}
              <p className="pt-1 text-xs">Guidance is computed from the displayed forecast values only. It is not a safety assessment.</p>
            </CardContent>
          </Card>
          <SourceNote source={query.data.source} note={query.data.note} />
        </>
      )}

      <div className="flex gap-2 rounded-xl border border-border/60 bg-muted/20 p-4 text-xs leading-relaxed text-muted-foreground"><Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p>Forecast skill decreases with lead time. Re-check the forecast before travel, especially for severe conditions. <Badge variant="outline" className="mx-1">14-day horizon</Badge></p></div>
    </div>
  );
}
