import { Droplets, Sunrise, Sunset, Wind } from 'lucide-react';
import { WeatherIcon } from './WeatherIcon';
import { useSettings } from '@/context/SettingsContext';
import { formatTemperature, formatPrecipitation, formatWind } from '@/utils/units';
import { conditionLabel } from '@/utils/conditions';
import { formatDateLabel, formatLocalTime, formatPercent } from '@/utils/format';
import type { DailyPoint } from '@/types/weather';

export function ForecastTable({ days, timeZone }: { days: DailyPoint[]; timeZone?: string }) {
  const { units } = useSettings();
  if (days.length === 0) return <p className="py-8 text-center text-sm text-muted-foreground">No daily forecast was returned for this location.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] border-separate border-spacing-y-1 text-sm">
        <thead>
          <tr className="text-left text-[10px] uppercase tracking-widest text-muted-foreground">
            <th className="px-3 py-2 font-medium">Day</th>
            <th className="px-3 py-2 font-medium">Condition</th>
            <th className="px-3 py-2 font-medium">High / Low</th>
            <th className="px-3 py-2 font-medium">Rain</th>
            <th className="px-3 py-2 font-medium">Wind</th>
            <th className="px-3 py-2 font-medium">UV</th>
            <th className="px-3 py-2 font-medium">Sun</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date} className="bg-muted/20 transition hover:bg-accent/40">
              <td className="rounded-l-xl px-3 py-3 font-medium">{formatDateLabel(day.date)}</td>
              <td className="px-3 py-3">
                <span className="flex items-center gap-2"><WeatherIcon code={day.weather_code} size={30} animated={false} /><span className="text-xs text-muted-foreground">{conditionLabel(day.weather_code)}</span></span>
              </td>
              <td className="px-3 py-3">
                <span className="font-semibold">{formatTemperature(day.temperature_max, units)}</span>
                <span className="ml-2 text-muted-foreground">{formatTemperature(day.temperature_min, units)}</span>
              </td>
              <td className="px-3 py-3">
                <span className="flex items-center gap-2 text-xs"><Droplets className="h-3.5 w-3.5 text-cyan-400" />{formatPercent(day.precipitation_probability)}</span>
                <span className="text-[10px] text-muted-foreground">{formatPrecipitation(day.precipitation, units)}</span>
              </td>
              <td className="px-3 py-3 text-xs"><span className="inline-flex items-center gap-1.5"><Wind className="h-3.5 w-3.5 text-muted-foreground" />{formatWind(day.wind_speed, units)}</span></td>
              <td className="px-3 py-3 text-xs">{day.uv_index == null ? '—' : day.uv_index.toFixed(1)}</td>
              <td className="rounded-r-xl px-3 py-3 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1"><Sunrise className="h-3 w-3" />{formatLocalTime(day.sunrise, timeZone)}</span>
                <span className="mt-0.5 flex items-center gap-1"><Sunset className="h-3 w-3" />{formatLocalTime(day.sunset, timeZone)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
