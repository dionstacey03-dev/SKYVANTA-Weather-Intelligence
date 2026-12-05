import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Crosshair, Expand, Layers3, MapPinned, RotateCcw } from 'lucide-react';
import type { LatLngBounds } from 'leaflet';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LocationSearch } from '@/components/common/LocationSearch';
import { useLocations } from '@/context/LocationContext';
import { useToast } from '@/context/ToastContext';
import { apiFetch } from '@/services/api';
import { weatherService } from '@/services/weatherService';
import { formatPrecipitation, formatTemperature, formatWind } from '@/utils/units';
import { locationLabel } from '@/utils/format';

type Layer = 'temperature' | 'precipitation' | 'wind' | 'cloud';
const LAYERS: Array<{ id: Layer; label: string; unit: string }> = [
  { id: 'temperature', label: 'Temperature', unit: '°C' },
  { id: 'precipitation', label: 'Precipitation', unit: 'mm' },
  { id: 'wind', label: 'Wind', unit: 'km/h' },
  { id: 'cloud', label: 'Cloud', unit: '%' },
];

function MapEventBridge({ onBounds }: { onBounds: (bounds: LatLngBounds) => void }) {
  const map = useMap();
  useMapEvents({
    moveend() { onBounds(map.getBounds()); },
  });
  return null;
}

function MapController({ latitude, longitude, resetSignal }: { latitude: number; longitude: number; resetSignal: number }) {
  const map = useMap();
  useEffect(() => {
    if (resetSignal > 0) map.flyTo([latitude, longitude], 7, { duration: 1 });
  }, [resetSignal, latitude, longitude, map]);
  return null;
}

function valueColor(layer: Layer, value: number): string {
  if (layer === 'temperature') return value < 5 ? '#38BDF8' : value < 15 ? '#34D399' : value < 25 ? '#FBBF24' : '#FB7185';
  if (layer === 'precipitation') return value < 0.2 ? '#94A3B8' : value < 1 ? '#38BDF8' : value < 5 ? '#6366F1' : '#A855F7';
  if (layer === 'wind') return value < 10 ? '#34D399' : value < 25 ? '#FBBF24' : '#FB7185';
  return value < 25 ? '#64748B' : value < 65 ? '#94A3B8' : '#E2E8F0';
}

function formatValue(layer: Layer, value: number): string {
  if (layer === 'temperature') return formatTemperature(value, { temperature_unit: 'celsius', wind_unit: 'kmh', pressure_unit: 'hpa', precipitation_unit: 'mm' });
  if (layer === 'precipitation') return formatPrecipitation(value, { temperature_unit: 'celsius', wind_unit: 'kmh', pressure_unit: 'hpa', precipitation_unit: 'mm' });
  if (layer === 'wind') return formatWind(value, { temperature_unit: 'celsius', wind_unit: 'kmh', pressure_unit: 'hpa', precipitation_unit: 'mm' });
  return `${Math.round(value)}%`;
}

export default function MapsPage() {
  const { location, setLocation } = useLocations();
  const { toast } = useToast();
  const [layer, setLayer] = useState<Layer>('temperature');
  const [bounds, setBounds] = useState({ north: location.latitude + 6, south: location.latitude - 6, east: location.longitude + 6, west: location.longitude - 6 });
  const [resetSignal, setResetSignal] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const pointsQuery = useQuery({
    queryKey: ['skyvanta', 'map', bounds, layer],
    queryFn: () => weatherService.mapPoints(bounds, layer),
    staleTime: 5 * 60 * 1000,
  });

  const radarQuery = useQuery({
    queryKey: ['skyvanta', 'radar'],
    queryFn: () => apiFetch<{ available: boolean; tile_url?: string; attribution?: string; reason?: string }>('/map/radar'),
    staleTime: 10 * 60 * 1000,
  });

  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void containerRef.current?.requestFullscreen?.();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Atmospheric visualisation"
        title="Weather maps"
        description="Interactive map of live provider data. Point values are model/observation samples — not radar or satellite imagery unless a radar source is explicitly configured."
        actions={<Badge variant={radarQuery.data?.available ? 'success' : 'outline'}>{radarQuery.data?.available ? 'Radar tiles enabled' : 'Radar not configured'}</Badge>}
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Card className="overflow-hidden p-0">
          <div ref={containerRef} className="relative h-[620px] w-full bg-slate-900">
            <MapContainer center={[location.latitude, location.longitude]} zoom={6} scrollWheelZoom className="h-full w-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {radarQuery.data?.available && radarQuery.data.tile_url && (
                <TileLayer url={radarQuery.data.tile_url} attribution={radarQuery.data.attribution ?? 'RainViewer'} opacity={0.55} />
              )}
              <MapEventBridge onBounds={(value) => setBounds({ north: value.getNorth(), south: value.getSouth(), east: value.getEast(), west: value.getWest() })} />
              <MapController latitude={location.latitude} longitude={location.longitude} resetSignal={resetSignal} />
              {pointsQuery.data?.points.map((point, index) => (
                <CircleMarker
                  key={`${point.latitude}-${point.longitude}-${index}`}
                  center={[point.latitude, point.longitude]}
                  radius={6}
                  pathOptions={{ color: '#0F172A', weight: 1.5, fillColor: point.value == null ? '#64748B' : valueColor(layer, point.value), fillOpacity: 0.9 }}
                >
                  <Popup>
                    <div className="text-xs">
                      <strong>{point.name ?? 'Grid sample'}</strong><br />
                      {LAYERS.find((item) => item.id === layer)?.label}: {point.value == null ? 'Unavailable' : formatValue(layer, point.value)}<br />
                      <span className="text-slate-500">Source: {pointsQuery.data?.source ?? 'Open-Meteo'}</span>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>

            <div className="absolute left-3 top-3 z-[500] flex flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-slate-950/80 p-2 backdrop-blur-xl">
              {LAYERS.map((item) => (
                <Button key={item.id} size="sm" variant={layer === item.id ? 'default' : 'ghost'} className="h-8 text-xs text-white" onClick={() => setLayer(item.id)}>{item.label}</Button>
              ))}
            </div>
            <div className="absolute right-3 top-3 z-[500] flex gap-1.5">
              <Button size="icon" variant="glass" className="h-9 w-9 text-white" title="Reset view" aria-label="Reset map view" onClick={() => setResetSignal((value) => value + 1)}><RotateCcw className="h-4 w-4" /></Button>
              <Button size="icon" variant="glass" className="h-9 w-9 text-white" title="Fullscreen" aria-label="Toggle fullscreen" onClick={fullscreen}><Expand className="h-4 w-4" /></Button>
            </div>
            <div className="absolute bottom-3 left-3 z-[500] max-w-[300px] rounded-2xl border border-white/10 bg-slate-950/80 p-3 text-[11px] text-slate-200 backdrop-blur-xl">
              <div className="mb-2 flex items-center gap-1.5 font-semibold"><Layers3 className="h-3.5 w-3.5 text-cyan-300" />{LAYERS.find((item) => item.id === layer)?.label} layer <span className="text-slate-400">({LAYERS.find((item) => item.id === layer)?.unit})</span></div>
              <div className="flex h-2 overflow-hidden rounded-full bg-gradient-to-r from-sky-500 via-emerald-400 via-40% to-rose-500" />
              <div className="mt-1 flex justify-between text-[9px] text-slate-400"><span>Low</span><span>High</span></div>
              <p className="mt-2 text-[10px] leading-relaxed text-slate-400">{pointsQuery.data ? `${pointsQuery.data.points.length} sampled locations · ${pointsQuery.data.source}` : 'Loading samples…'}</p>
            </div>
            {pointsQuery.isError && <div className="absolute bottom-3 right-3 z-[500] rounded-xl border border-rose-500/30 bg-slate-950/90 p-3 text-xs text-rose-300">Map data unavailable. Try another area.</div>}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardContent className="p-4">
              <label className="mb-2 block text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Find on map</label>
              <LocationSearch size="compact" placeholder="Search a city…" onSelect={(loc) => { setLocation(loc); setBounds({ north: loc.latitude + 3, south: loc.latitude - 3, east: loc.longitude + 3, west: loc.longitude - 3 }); setResetSignal((value) => value + 1); }} />
              <div className="mt-4 rounded-xl border border-border/60 bg-muted/20 p-3 text-xs">
                <div className="flex items-center gap-2 font-medium"><MapPinned className="h-3.5 w-3.5 text-primary" />{location.name}</div>
                <div className="mt-1 text-muted-foreground">{locationLabel(location.name, location.admin1, location.country)}</div>
                <div className="mt-1 font-mono text-[10px] text-muted-foreground">{location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3 p-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-2 font-medium text-foreground"><Crosshair className="h-3.5 w-3.5 text-primary" />About these layers</div>
              <p>Values are sampled from Open-Meteo at discrete geographic points and interpolated visually by Leaflet markers. They are not a continuous radar field.</p>
              {!radarQuery.data?.available && <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-2 text-[11px] text-amber-200/80">{radarQuery.data?.reason ?? 'Radar imagery requires a configured provider key; it is not shown.'}</p>}
              <Button size="sm" variant="outline" className="w-full" onClick={() => { setLocation(location); setResetSignal((value) => value + 1); toast.info('Map view reset to your selected location'); }}>Centre on {location.name}</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
