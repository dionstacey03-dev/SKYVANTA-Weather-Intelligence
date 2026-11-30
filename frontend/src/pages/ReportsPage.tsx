import { useState } from 'react';
import { Download, FileText, Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { LocationSearch } from '@/components/common/LocationSearch';
import { useLocations } from '@/context/LocationContext';
import { useToast } from '@/context/ToastContext';
import { downloadWeatherReport } from '@/services/reportService';
import { errorMessage } from '@/services/api';
import { locationLabel } from '@/utils/format';

export default function ReportsPage() {
  const { location } = useLocations();
  const { toast } = useToast();
  const [target, setTarget] = useState(location);
  const [days, setDays] = useState(7);
  const [includeAir, setIncludeAir] = useState(true);
  const [generating, setGenerating] = useState(false);

  const generate = async () => {
    setGenerating(true);
    try {
      await downloadWeatherReport({ location: target, days, include_air_quality: includeAir });
      toast.success('SKYVANTA report downloaded');
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reports & briefings"
        title="Weather reports"
        description="Generate a PDF briefing containing real forecast values, charts, source attribution and a generation timestamp."
        badge="PDF export"
      />

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader><CardTitle>Report configuration</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-muted-foreground">Location</label>
              <LocationSearch showGeolocation={false} onSelect={setTarget} placeholder="Search a city…" />
              <p className="mt-1.5 text-xs text-muted-foreground">{locationLabel(target.name, target.admin1, target.country)} · {target.latitude.toFixed(3)}, {target.longitude.toFixed(3)}</p>
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-muted-foreground" htmlFor="report-days">Forecast period (days)</label>
              <Input id="report-days" type="number" min={1} max={14} value={days} onChange={(event) => setDays(Math.min(14, Math.max(1, Number(event.target.value) || 1)))} className="w-32" />
              <p className="mt-1.5 text-[11px] text-muted-foreground">Open-Meteo supports up to 16 days; SKYVANTA limits reports to 14.</p>
            </div>
            <label className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 p-3 text-sm">
              <span><span className="block font-medium">Include air quality</span><span className="block text-[11px] text-muted-foreground">CAMS pollutant values when available</span></span>
              <Switch checked={includeAir} onCheckedChange={setIncludeAir} aria-label="Include air quality" />
            </label>
            <Button className="w-full" onClick={() => void generate()} disabled={generating}>
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}{generating ? 'Generating report…' : 'Generate PDF report'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>What's included</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            {[
              'SKYVANTA branding, location and generation timestamp',
              'Current conditions with provider attribution',
              'Daily forecast table with temperature, rain, wind and UV',
              'Temperature trend chart drawn from real values',
              'Air-quality snapshot when available',
              'Explicit forecast-uncertainty and data-source notes',
            ].map((item) => <div key={item} className="flex gap-2"><FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /><span>{item}</span></div>)}
            <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-200/80">Reports are generated from live provider responses at request time. Missing values are shown as unavailable, never estimated.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
