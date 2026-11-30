import { useState } from 'react';
import { CalendarDays, Info } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, LoadingState } from '@/components/common/StateViews';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { DailyTemperatureChart } from '@/components/weather/WeatherCharts';
import { SourceNote } from '@/components/weather/SourceNote';
import { useHistorical } from '@/hooks/useWeather';
import { useLocations } from '@/context/LocationContext';
import { useSettings } from '@/context/SettingsContext';
import { errorMessage } from '@/services/api';
import { locationLabel } from '@/utils/format';
import { formatPrecipitation, formatTemperature, formatWind } from '@/utils/units';

const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);

export default function HistoricalPage() {
  const { location } = useLocations();
  const { units } = useSettings();
  const [start, setStart] = useState(daysAgo(7));
  const [end, setEnd] = useState(daysAgo(1));
  const [submitted, setSubmitted] = useState({ start: daysAgo(7), end: daysAgo(1) });

  const valid = submitted.start <= submitted.end && submitted.end <= today();
  const query = useHistorical(location, submitted.start, submitted.end, valid);

  const rainValues = (query.data?.daily ?? []).map((day) => day.precipitation).filter((value): value is number => value != null);
  const totalRain = rainValues.length ? rainValues.reduce((sum, value) => sum + value, 0) : null;
  const avgTemp = query.data?.daily?.length ? query.data.daily.reduce((sum, day) => sum + (day.temperature_max + day.temperature_min) / 2, 0) / query.data.daily.length : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Historical records"
        title="Past weather"
        description={`Archive data for ${locationLabel(location.name, location.admin1, location.country)}. Availability depends on the provider's historical coverage.`}
        badge="Observations / reanalysis"
      />

      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 p-5">
          <div><label className="mb-1.5 block text-[11px] font-medium text-muted-foreground" htmlFor="hist-start">Start date</label><Input id="hist-start" type="date" max={today()} value={start} onChange={(event) => setStart(event.target.value)} className="w-[170px]" /></div>
          <div><label className="mb-1.5 block text-[11px] font-medium text-muted-foreground" htmlFor="hist-end">End date</label><Input id="hist-end" type="date" max={today()} value={end} onChange={(event) => setEnd(event.target.value)} className="w-[170px]" /></div>
          <Button onClick={() => setSubmitted({ start, end })} disabled={!start || !end || start > end}><CalendarDays className="h-4 w-4" />Load records</Button>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => { setStart(daysAgo(7)); setEnd(daysAgo(1)); setSubmitted({ start: daysAgo(7), end: daysAgo(1) }); }}>Last 7 days</Button>
            <Button size="sm" variant="outline" onClick={() => { setStart(daysAgo(30)); setEnd(daysAgo(1)); setSubmitted({ start: daysAgo(30), end: daysAgo(1) }); }}>Last 30 days</Button>
          </div>
          {!valid && <Badge variant="warning">End date must be in the past and after the start date</Badge>}
        </CardContent>
      </Card>

      {query.isPending ? <LoadingState label="Retrieving archive records…" /> : query.isError ? <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} /> : query.data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Card className="p-4"><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Days available</div><div className="mt-2 font-display text-3xl font-bold">{query.data.daily.length}</div></Card>
            <Card className="p-4"><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Average temperature</div><div className="mt-2 font-display text-3xl font-bold">{avgTemp == null ? '—' : formatTemperature(avgTemp, units, 1)}</div></Card>
            <Card className="p-4"><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Total precipitation</div><div className="mt-2 font-display text-3xl font-bold">{formatPrecipitation(totalRain, units)}</div></Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Daily temperature & rain chance</CardTitle></CardHeader>
            <CardContent>{query.data.daily.length ? <DailyTemperatureChart daily={query.data.daily} units={units} /> : <p className="py-10 text-center text-sm text-muted-foreground">No historical records were returned for this date range.</p>}</CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Record table</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead><tr className="text-left text-[10px] uppercase tracking-widest text-muted-foreground"><th className="py-2">Date</th><th>High</th><th>Low</th><th>Precipitation</th><th>Wind</th></tr></thead>
                <tbody>
                  {query.data.daily.map((day) => (
                    <tr key={day.date} className="border-t border-border/50">
                      <td className="py-2.5 font-medium">{day.date}</td>
                      <td>{formatTemperature(day.temperature_max, units)}</td>
                      <td className="text-muted-foreground">{formatTemperature(day.temperature_min, units)}</td>
                      <td>{formatPrecipitation(day.precipitation, units)}</td>
                      <td>{formatWind(day.wind_speed, units)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
          <SourceNote source={query.data.source} note="Historical values are model reanalysis or observations supplied by Open-Meteo. Gaps are left empty rather than filled with estimates." />
        </>
      ) : null}

      <div className="flex gap-2 rounded-xl border border-border/60 bg-muted/20 p-4 text-xs leading-relaxed text-muted-foreground"><Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p>Open-Meteo's archive typically begins in 1940, with coverage varying by region. SKYVANTA never fabricates missing historical values.</p></div>
    </div>
  );
}
