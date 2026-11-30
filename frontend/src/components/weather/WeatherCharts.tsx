import {
  Area, AreaChart, Bar, CartesianGrid, ComposedChart, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import { useSettings } from '@/context/SettingsContext';
import { formatDateLabel, formatLocalTime } from '@/utils/format';
import { chartPrecipitation, chartTemperature, chartWind, temperatureSymbol, windSymbol } from '@/utils/units';
import type { DailyPoint, HourlyPoint } from '@/types/weather';
import type { UnitPreference } from '@/utils/units';

const AXIS = { stroke: 'hsl(var(--muted-foreground))', fontSize: 11 };
const GRID = 'hsl(var(--border))';

function ChartTooltip({ active, payload, label, formatter }: TooltipProps<number, string> & { formatter?: (value: number, name: string) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card/95 px-3 py-2 text-xs shadow-2xl backdrop-blur-xl">
      <div className="mb-1 font-medium text-foreground">{label}</div>
      {payload.map((entry) => (
        <div key={String(entry.dataKey)} className="flex items-center gap-2 text-muted-foreground">
          <span className="h-2 w-2 rounded-full" style={{ background: entry.color }} />
          <span>{entry.name}:</span>
          <span className="font-medium text-foreground">{formatter ? formatter(Number(entry.value), String(entry.name)) : String(entry.value)}</span>
        </div>
      ))}
    </div>
  );
}

interface HourlyChartsProps { hourly: HourlyPoint[]; timeZone?: string }

export function HourlyTemperatureChart({ hourly, timeZone }: HourlyChartsProps) {
  const { units } = useSettings();
  const data = hourly.map((point) => ({
    time: formatLocalTime(point.time, timeZone),
    temp: chartTemperature(point.temperature, units),
    feels: chartTemperature(point.apparent_temperature ?? point.temperature, units),
  }));
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22D3EE" stopOpacity={0.35} /><stop offset="100%" stopColor="#22D3EE" stopOpacity={0} /></linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 6" stroke={GRID} vertical={false} />
          <XAxis dataKey="time" tick={AXIS} tickLine={false} axisLine={false} minTickGap={28} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} unit={`°`} />
          <Tooltip content={<ChartTooltip formatter={(value) => `${value}${temperatureSymbol(units)}`} />} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Area type="monotone" dataKey="temp" name="Temperature" stroke="#22D3EE" strokeWidth={2.5} fill="url(#tempFill)" />
          <Line type="monotone" dataKey="feels" name="Feels like" stroke="#8B5CF6" strokeWidth={1.6} strokeDasharray="4 4" dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PrecipitationChart({ hourly, timeZone }: HourlyChartsProps) {
  const { units } = useSettings();
  const data = hourly.map((point) => ({
    time: formatLocalTime(point.time, timeZone),
    rain: chartPrecipitation(point.precipitation, units),
    chance: point.precipitation_probability == null ? null : Math.round(point.precipitation_probability),
  }));
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 6" stroke={GRID} vertical={false} />
          <XAxis dataKey="time" tick={AXIS} tickLine={false} axisLine={false} minTickGap={28} />
          <YAxis yAxisId="left" tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={AXIS} tickLine={false} axisLine={false} unit="%" />
          <Tooltip content={<ChartTooltip formatter={(value, name) => name === 'Chance' ? `${value}%` : `${value} ${units.precipitation_unit}`} />} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar yAxisId="left" dataKey="rain" name="Precipitation" fill="#38BDF8" fillOpacity={0.75} radius={[4, 4, 0, 0]} />
          <Line yAxisId="right" type="monotone" dataKey="chance" name="Chance" stroke="#A78BFA" strokeWidth={2} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WindHumidityChart({ hourly, timeZone }: HourlyChartsProps) {
  const { units } = useSettings();
  const data = hourly.map((point) => ({
    time: formatLocalTime(point.time, timeZone),
    wind: chartWind(point.wind_speed, units),
    humidity: point.humidity == null ? null : Math.round(point.humidity),
  }));
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 6" stroke={GRID} vertical={false} />
          <XAxis dataKey="time" tick={AXIS} tickLine={false} axisLine={false} minTickGap={28} />
          <YAxis yAxisId="left" tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={AXIS} tickLine={false} axisLine={false} unit="%" />
          <Tooltip content={<ChartTooltip formatter={(value, name) => name === 'Humidity' ? `${value}%` : `${value} ${windSymbol(units)}`} />} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Line yAxisId="left" type="monotone" dataKey="wind" name="Wind" stroke="#34D399" strokeWidth={2.4} dot={false} />
          <Line yAxisId="right" type="monotone" dataKey="humidity" name="Humidity" stroke="#FBBF24" strokeWidth={1.8} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function UVChart({ hourly, timeZone }: HourlyChartsProps) {
  const data = hourly.map((point) => ({ time: formatLocalTime(point.time, timeZone), uv: point.uv_index == null ? null : Number(point.uv_index.toFixed(1)) }));
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs><linearGradient id="uvFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#A78BFA" stopOpacity={0.45} /><stop offset="100%" stopColor="#A78BFA" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid strokeDasharray="3 6" stroke={GRID} vertical={false} />
          <XAxis dataKey="time" tick={AXIS} tickLine={false} axisLine={false} minTickGap={28} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} />
          <Tooltip content={<ChartTooltip formatter={(value) => String(value)} />} />
          <Area type="monotone" dataKey="uv" name="UV index" stroke="#A78BFA" strokeWidth={2.4} fill="url(#uvFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DailyTemperatureChart({ daily, units }: { daily: DailyPoint[]; units: UnitPreference }) {
  const data = daily.map((point) => ({
    date: formatDateLabel(point.date, { day: 'numeric', month: 'short' }),
    max: chartTemperature(point.temperature_max, units),
    min: chartTemperature(point.temperature_min, units),
    rain: point.precipitation_probability == null ? null : Math.round(point.precipitation_probability),
  }));
  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 6" stroke={GRID} vertical={false} />
          <XAxis dataKey="date" tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis yAxisId="temp" tick={AXIS} tickLine={false} axisLine={false} unit="°" />
          <YAxis yAxisId="rain" orientation="right" domain={[0, 100]} tick={AXIS} tickLine={false} axisLine={false} unit="%" />
          <Tooltip content={<ChartTooltip formatter={(value, name) => name === 'Rain chance' ? `${value}%` : `${value}${temperatureSymbol(units)}`} />} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar yAxisId="rain" dataKey="rain" name="Rain chance" fill="#6366F1" fillOpacity={0.35} radius={[4, 4, 0, 0]} />
          <Line yAxisId="temp" type="monotone" dataKey="max" name="High" stroke="#FBBF24" strokeWidth={2.5} dot={{ r: 3 }} />
          <Line yAxisId="temp" type="monotone" dataKey="min" name="Low" stroke="#38BDF8" strokeWidth={2.5} dot={{ r: 3 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
