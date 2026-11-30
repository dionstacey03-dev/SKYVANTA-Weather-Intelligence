import { motion } from 'framer-motion';
import { Droplets, MapPin, RefreshCw, Sunrise, Sunset, Wind } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { WeatherIcon } from './WeatherIcon';
import { SourceNote } from './SourceNote';
import { useLocalClock } from '@/hooks/useLocalClock';
import { useSettings } from '@/context/SettingsContext';
import { CONDITION_GRADIENTS, compassDirection, conditionKind } from '@/utils/conditions';
import { formatLocalTime, locationLabel } from '@/utils/format';
import { formatTemperature, formatWind, formatPrecipitation } from '@/utils/units';
import type { CurrentWeather, GeoLocation } from '@/types/weather';
import { cn } from '@/lib/cn';

interface CurrentHeroProps {
  location: GeoLocation;
  current: CurrentWeather;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export function CurrentHero({ location, current, refreshing, onRefresh }: CurrentHeroProps) {
  const { units } = useSettings();
  const { time, date } = useLocalClock(location.timezone);
  const gradient = CONDITION_GRADIENTS[conditionKind(current.weather_code)];

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br p-6 text-white shadow-panel sm:p-8', gradient)}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,.12),transparent_45%)]" aria-hidden="true" />
      {conditionKind(current.weather_code) === 'rain' && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-30" aria-hidden="true">
          {Array.from({ length: 18 }).map((_, i) => <span key={i} className="absolute top-[-30px] h-8 w-px animate-rain-fall bg-cyan-200" style={{ left: `${(i * 5.7) % 100}%`, animationDelay: `${(i % 6) * 0.22}s` }} />)}
        </div>
      )}

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-white/70">
            <MapPin className="h-3.5 w-3.5" />
            <span className="font-medium text-white">{locationLabel(location.name, location.admin1, location.country)}</span>
            <Badge variant="glass" className="border-white/20 bg-white/10 text-white/90">{date} · {time}</Badge>
            {current.is_day ? null : <Badge variant="glass" className="border-white/20 bg-white/10 text-white/80">Night</Badge>}
          </div>

          <div className="mt-5 flex items-center gap-5">
            <WeatherIcon code={current.weather_code} isDay={current.is_day} size={96} />
            <div>
              <div className="font-display text-6xl font-bold leading-none tracking-tight sm:text-7xl">{formatTemperature(current.temperature, units)}</div>
              <div className="mt-2 text-lg font-medium text-white/90">{current.condition}</div>
              <div className="mt-1 text-sm text-white/65">Feels like {formatTemperature(current.apparent_temperature, units)}</div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs text-white/75">
            <span className="inline-flex items-center gap-1.5"><Wind className="h-3.5 w-3.5" />{formatWind(current.wind_speed, units)} {compassDirection(current.wind_direction)}</span>
            <span className="inline-flex items-center gap-1.5"><Droplets className="h-3.5 w-3.5" />{current.humidity == null ? 'Humidity unavailable' : `${Math.round(current.humidity)}% humidity`}</span>
            <span className="inline-flex items-center gap-1.5">Precipitation {formatPrecipitation(current.precipitation, units)}</span>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xl">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-white/65"><Sunrise className="h-3.5 w-3.5" />Sunrise</div>
            <div className="mt-1 font-display text-xl font-semibold">{formatLocalTime(current.sunrise, location.timezone)}</div>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xl">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-white/65"><Sunset className="h-3.5 w-3.5" />Sunset</div>
            <div className="mt-1 font-display text-xl font-semibold">{formatLocalTime(current.sunset, location.timezone)}</div>
          </div>
          {onRefresh && (
            <Button variant="glass" size="sm" onClick={onRefresh} disabled={refreshing} className="self-start text-white">
              <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} />{refreshing ? 'Refreshing' : 'Refresh data'}
            </Button>
          )}
        </div>
      </div>

      <div className="relative mt-6 border-t border-white/10 pt-4">
        <SourceNote source={current.source} className="text-white/60" note="Current conditions are provider observations or model estimates, not station-verified official readings." />
        {current.source.stale && <Badge variant="warning" className="mt-2">Cached data — live refresh failed</Badge>}
      </div>
    </motion.section>
  );
}
