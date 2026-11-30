import { WeatherIcon } from './WeatherIcon';
import { useSettings } from '@/context/SettingsContext';
import { formatTemperature, formatWind } from '@/utils/units';
import { formatLocalTime, formatPercent } from '@/utils/format';
import type { HourlyPoint } from '@/types/weather';

export function HourlyStrip({ hours, timeZone }: { hours: HourlyPoint[]; timeZone?: string }) {
  const { units } = useSettings();
  return (
    <div className="flex gap-3 overflow-x-auto pb-3 [scrollbar-width:thin]" role="list" aria-label="Hourly forecast">
      {hours.map((hour, index) => (
        <div key={`${hour.time}-${index}`} className="flex min-w-[104px] shrink-0 flex-col items-center gap-2 rounded-2xl border border-border/60 bg-card/70 px-3 py-4 transition hover:border-primary/30" role="listitem">
          <span className="text-[11px] font-medium text-muted-foreground">{index === 0 ? 'Now' : formatLocalTime(hour.time, timeZone)}</span>
          <WeatherIcon code={hour.weather_code} size={38} />
          <span className="font-display text-lg font-semibold">{formatTemperature(hour.temperature, units)}</span>
          <span className="text-[10px] text-cyan-300">{formatPercent(hour.precipitation_probability)}</span>
          <span className="text-[10px] text-muted-foreground">{formatWind(hour.wind_speed, units, 0)}</span>
        </div>
      ))}
    </div>
  );
}
