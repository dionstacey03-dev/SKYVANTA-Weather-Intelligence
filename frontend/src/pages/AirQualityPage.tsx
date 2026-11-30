import { useQuery } from '@tanstack/react-query';
import { Info } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, LoadingState } from '@/components/common/StateViews';
import { AirQualityCard } from '@/components/weather/AirQualityCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useAirQuality } from '@/hooks/useWeather';
import { useLocations } from '@/context/LocationContext';
import { weatherService } from '@/services/weatherService';
import { errorMessage } from '@/services/api';
import { formatLocalTime, locationLabel } from '@/utils/format';

export default function AirQualityPage() {
  const { location } = useLocations();
  const query = useAirQuality(location);
  const forecast = useQuery({
    queryKey: ['skyvanta', 'air', 'forecast', location.latitude, location.longitude],
    queryFn: () => weatherService.airQuality(location.latitude, location.longitude),
    staleTime: 10 * 60 * 1000,
  });

  if (query.isPending) return <LoadingState label="Reading atmospheric composition…" />;
  if (query.isError) return <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />;

  const data = query.data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Environmental intelligence"
        title="Air quality"
        description={`Modelled pollutant concentrations for ${locationLabel(location.name, location.admin1, location.country)}. Values come from CAMS via Open-Meteo.`}
        badge="Model data"
      />
      <AirQualityCard data={data} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Understanding the AQI</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            {[
              { range: '0–20', label: 'Good', color: '#34D399' },
              { range: '21–40', label: 'Fair', color: '#A3E635' },
              { range: '41–60', label: 'Moderate', color: '#FBBF24' },
              { range: '61–80', label: 'Poor', color: '#FB923C' },
              { range: '81–100', label: 'Very poor', color: '#F87171' },
            ].map((item) => (
              <div key={item.range} className="flex items-center gap-3">
                <span className="w-14 font-mono text-xs">{item.range}</span>
                <Progress className="h-1.5 flex-1" value={parseInt(item.range.split('–')[1] ?? '0', 10)} indicatorClassName="" />
                <span className="w-20 text-xs" style={{ color: item.color }}>{item.label}</span>
              </div>
            ))}
            <p className="pt-2 text-xs leading-relaxed">The European AQI scale shown here is computed by the provider from modelled pollutant concentrations. It is not an official government air-quality warning.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Pollutant readings</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {data && [
              { label: 'PM2.5', value: data.pm2_5 },
              { label: 'PM10', value: data.pm10 },
              { label: 'Carbon monoxide', value: data.carbon_monoxide },
              { label: 'Nitrogen dioxide', value: data.nitrogen_dioxide },
              { label: 'Ozone', value: data.ozone },
              { label: 'Sulphur dioxide', value: data.sulphur_dioxide },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5 text-sm">
                <span className="text-muted-foreground">{item.label}</span>
                <span className="font-display font-semibold">{item.value ?? '—'} <span className="text-[10px] font-normal text-muted-foreground">{item.value != null ? 'µg/m³' : ''}</span></span>
              </div>
            ))}
            {!data && <p className="text-sm text-muted-foreground">No pollutant data returned.</p>}
          </CardContent>
        </Card>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-border/60 bg-muted/20 p-4 text-xs leading-relaxed text-muted-foreground"><Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p>Sample time: {data ? formatLocalTime(data.time, location.timezone, true) : 'unavailable'}. {forecast.isError ? 'Forecast refresh unavailable.' : ''} Health guidance is generic and does not replace medical advice.</p></div>
    </div>
  );
}
