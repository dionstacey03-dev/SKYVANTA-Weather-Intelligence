import { Activity, Wind } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { SourceNote } from './SourceNote';
import { aqiCategory } from '@/utils/conditions';
import { clamp } from '@/utils/format';
import type { AirQuality } from '@/types/weather';

export function AirQualityCard({ data }: { data: AirQuality | null | undefined }) {
  if (!data) {
    return (
      <Card>
        <CardHeader><CardTitle>Air quality</CardTitle></CardHeader>
        <CardContent><p className="text-sm text-muted-foreground">Air quality data is unavailable for this location from the configured provider.</p></CardContent>
      </Card>
    );
  }

  const aqi = data.european_aqi ?? data.us_aqi;
  const category = aqiCategory(aqi);
  const pollutants = [
    { label: 'PM2.5', value: data.pm2_5, unit: 'µg/m³', max: 75 },
    { label: 'PM10', value: data.pm10, unit: 'µg/m³', max: 150 },
    { label: 'O₃', value: data.ozone, unit: 'µg/m³', max: 240 },
    { label: 'NO₂', value: data.nitrogen_dioxide, unit: 'µg/m³', max: 200 },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Air quality</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">European AQI scale · CAMS via Open-Meteo</p>
        </div>
        <Activity className="h-5 w-5 text-emerald-400" />
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-end gap-4">
          <div className="font-display text-5xl font-bold" style={{ color: category.color }}>{aqi ?? '—'}</div>
          <div className="pb-1.5">
            <div className="text-sm font-semibold" style={{ color: category.color }}>{category.label}</div>
            <div className="max-w-[240px] text-xs text-muted-foreground">{category.description}</div>
          </div>
        </div>
        <div>
          <div className="mb-1.5 flex justify-between text-[10px] text-muted-foreground"><span>Good</span><span>Extremely poor</span></div>
          <Progress value={clamp(((aqi ?? 0) / 100) * 100, 0, 100)} indicatorClassName="bg-gradient-to-r from-emerald-400 via-amber-400 to-fuchsia-500" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {pollutants.map((item) => (
            <div key={item.label} className="rounded-xl border border-border/60 bg-muted/20 p-3">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground"><Wind className="h-3 w-3" />{item.label}</div>
              <div className="mt-1.5 font-display text-lg font-semibold">{item.value ?? '—'}<span className="ml-1 text-[10px] font-normal text-muted-foreground">{item.value != null ? item.unit : ''}</span></div>
              {item.value != null && <Progress className="mt-2 h-1" value={clamp((item.value / item.max) * 100, 0, 100)} />}
            </div>
          ))}
        </div>
        <SourceNote source={data.source} note="Modelled air-quality values, not a government monitoring station reading." />
      </CardContent>
    </Card>
  );
}
