import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CloudRain, Compass, Info, MapPin } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, LoadingState } from '@/components/common/StateViews';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { WeatherIcon } from '@/components/weather/WeatherIcon';
import { AlertsPanel } from '@/components/weather/AlertsPanel';
import { ForecastTable } from '@/components/weather/ForecastTable';
import { useAlerts, useDaily, useWeather } from '@/hooks/useWeather';
import { useSettings } from '@/context/SettingsContext';
import { useLocations } from '@/context/LocationContext';
import { weatherService } from '@/services/weatherService';
import { errorMessage } from '@/services/api';
import { formatPrecipitation, formatTemperature, formatWind } from '@/utils/units';
import { conditionLabel } from '@/utils/conditions';
import { formatPercent } from '@/utils/format';
import type { GeoLocation } from '@/types/weather';

export const SRI_LANKA_CITIES: GeoLocation[] = [
  { name: 'Colombo', country: 'Sri Lanka', admin1: 'Western Province', latitude: 6.9271, longitude: 79.8612, timezone: 'Asia/Colombo' },
  { name: 'Negombo', country: 'Sri Lanka', admin1: 'Western Province', latitude: 7.2083, longitude: 79.8372, timezone: 'Asia/Colombo' },
  { name: 'Kandy', country: 'Sri Lanka', admin1: 'Central Province', latitude: 7.2906, longitude: 80.6337, timezone: 'Asia/Colombo' },
  { name: 'Galle', country: 'Sri Lanka', admin1: 'Southern Province', latitude: 6.0329, longitude: 80.2168, timezone: 'Asia/Colombo' },
  { name: 'Jaffna', country: 'Sri Lanka', admin1: 'Northern Province', latitude: 9.6615, longitude: 80.0255, timezone: 'Asia/Colombo' },
  { name: 'Nuwara Eliya', country: 'Sri Lanka', admin1: 'Central Province', latitude: 6.9497, longitude: 80.7891, timezone: 'Asia/Colombo' },
  { name: 'Anuradhapura', country: 'Sri Lanka', admin1: 'North Central Province', latitude: 8.3114, longitude: 80.4037, timezone: 'Asia/Colombo' },
  { name: 'Trincomalee', country: 'Sri Lanka', admin1: 'Eastern Province', latitude: 8.5674, longitude: 81.1868, timezone: 'Asia/Colombo' },
  { name: 'Batticaloa', country: 'Sri Lanka', admin1: 'Eastern Province', latitude: 7.2906, longitude: 81.6730, timezone: 'Asia/Colombo' },
  { name: 'Matara', country: 'Sri Lanka', admin1: 'Southern Province', latitude: 5.9489, longitude: 80.5353, timezone: 'Asia/Colombo' },
];

function monsoonContext(): string {
  const month = new Date().getMonth() + 1;
  if (month >= 5 && month <= 9) return 'South-West monsoon season (May–September): wetter conditions are climatologically more likely in the south-west and central highlands.';
  if (month === 10 || month === 11) return 'Inter-monsoon period: convection and afternoon thunderstorms are climatologically common across the island.';
  return 'North-East monsoon season (December–March): wetter conditions are climatologically more likely in the north-east and eastern coastal belt.';
}

export default function SriLankaPage() {
  const { units } = useSettings();
  const { setLocation } = useLocations();
  const [selected, setSelected] = useState<GeoLocation>(SRI_LANKA_CITIES[0]!);

  const weather = useWeather(selected);
  const daily = useDaily(selected, 7);
  const alerts = useAlerts(selected);
  const regional = useQuery({
    queryKey: ['skyvanta', 'sri-lanka', 'regional'],
    queryFn: () => weatherService.compare(SRI_LANKA_CITIES),
    staleTime: 10 * 60 * 1000,
  });

  const chartData = (regional.data ?? []).map((item) => ({
    name: item.location.name,
    temp: item.current ? (units.temperature_unit === 'fahrenheit' ? item.current.temperature * 9 / 5 + 32 : item.current.temperature) : 0,
    rain: item.current?.precipitation ?? 0,
    wind: item.current?.wind_speed ?? 0,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Regional intelligence · Sri Lanka"
        title="Sri Lanka weather intelligence"
        description="Real provider data for ten regional centres. Monsoon context is general climatology, not an official local warning."
        badge="10 regions"
      />

      <div className="flex flex-wrap gap-2">
        {SRI_LANKA_CITIES.map((city) => (
          <Button key={city.name} size="sm" variant={selected.name === city.name ? 'default' : 'outline'} onClick={() => setSelected(city)}>{city.name}</Button>
        ))}
      </div>

      {weather.isPending ? <LoadingState /> : weather.isError || !weather.data ? <ErrorState message={errorMessage(weather.error)} onRetry={() => void weather.refetch()} /> : (
        <>
          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <Card className="relative overflow-hidden border-cyan-500/20 bg-gradient-to-br from-[#0B2C52] via-[#123E6B] to-[#1B6FA8] p-6 text-white">
              <div className="flex items-start justify-between">
                <div><div className="flex items-center gap-2 text-xs text-white/70"><MapPin className="h-3.5 w-3.5" />{selected.name} · {selected.admin1}</div><div className="mt-4 flex items-center gap-4"><WeatherIcon code={weather.data.current.weather_code} isDay={weather.data.current.is_day} size={72} /><div><div className="font-display text-5xl font-bold">{formatTemperature(weather.data.current.temperature, units)}</div><div className="mt-1 text-sm text-white/80">{weather.data.current.condition}</div></div></div></div>
                <Badge variant="glass" className="border-white/20 bg-white/10 text-white">Live</Badge>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3 text-center text-xs">
                <div className="rounded-xl bg-white/10 p-3"><div className="text-white/65">Rainfall</div><div className="mt-1 font-display text-lg font-semibold">{formatPrecipitation(weather.data.current.precipitation, units)}</div></div>
                <div className="rounded-xl bg-white/10 p-3"><div className="text-white/65">Wind</div><div className="mt-1 font-display text-lg font-semibold">{formatWind(weather.data.current.wind_speed, units)}</div></div>
                <div className="rounded-xl bg-white/10 p-3"><div className="text-white/65">Humidity</div><div className="mt-1 font-display text-lg font-semibold">{formatPercent(weather.data.current.humidity)}</div></div>
              </div>
              <div className="mt-4"><Button size="sm" variant="glass" className="text-white" onClick={() => { setLocation(selected); }}>Set as dashboard location</Button></div>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Compass className="h-4 w-4 text-primary" />Monsoon context</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p className="leading-relaxed">{monsoonContext()}</p>
                <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs leading-relaxed text-amber-200/80">This is seasonal background information, not an official monsoon forecast or warning issued by the Department of Meteorology.</p>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-3 text-xs"><span className="text-muted-foreground">Provider update: </span>{new Date(weather.data.source.updated_at).toLocaleString()}</div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
            <Card>
              <CardHeader><CardTitle>Regional forecast · {selected.name}</CardTitle><p className="text-xs text-muted-foreground">7-day model outlook</p></CardHeader>
              <CardContent>{daily.data ? <ForecastTable days={daily.data.daily} timeZone={selected.timezone} /> : <p className="py-8 text-center text-sm text-muted-foreground">Forecast unavailable.</p>}</CardContent>
            </Card>
            <div className="space-y-4">
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><CloudRain className="h-4 w-4 text-primary" />Regional alerts</CardTitle></CardHeader>
                <CardContent>{alerts.data ? <AlertsPanel alerts={alerts.data.alerts} note={alerts.data.note} compact /> : <p className="text-sm text-muted-foreground">Alerts unavailable.</p>}</CardContent>
              </Card>
            </div>
          </div>

          <Card>
            <CardHeader><CardTitle>Island-wide comparison</CardTitle><p className="text-xs text-muted-foreground">Temperature (°C), rainfall (mm) and wind (km/h) from live provider data</p></CardHeader>
            <CardContent>
              {regional.isPending ? <p className="py-10 text-center text-sm text-muted-foreground">Fetching regional conditions…</p> : regional.isError ? <p className="text-sm text-rose-300">{errorMessage(regional.error)}</p> : (
                <>
                  <div className="h-[340px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 6" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval={0} angle={-20} textAnchor="end" height={58} />
                        <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 12, fontSize: 12 }} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar dataKey="temp" name="Temperature" fill="#22D3EE" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="rain" name="Rainfall" fill="#6366F1" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="wind" name="Wind" fill="#34D399" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                    {regional.data?.map((item, index) => (
                      <div key={`${item.location.name}-${index}`} className="rounded-xl border border-border/60 bg-muted/20 p-2.5 text-xs">
                        <div className="font-medium">{item.location.name}</div>
                        <div className="mt-1 text-muted-foreground">{item.current ? `${conditionLabel(item.current.weather_code)} · ${formatTemperature(item.current.temperature, units)}` : 'Unavailable'}</div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
          <div className="flex gap-2 rounded-xl border border-border/60 bg-muted/20 p-4 text-xs leading-relaxed text-muted-foreground"><Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p>Regional values are sampled at city coordinates (10–30 km apart). Localised microclimates and official warnings may differ. <Link className="text-primary underline" to="/maps">Use the map</Link> for nearby grid samples.</p></div>
        </>
      )}
    </div>
  );
}
